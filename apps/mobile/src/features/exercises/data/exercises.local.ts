import { asc, eq, inArray, isNull, or } from 'drizzle-orm';
import {
  type CreateCustomExerciseRequest,
  DEFAULT_EXERCISES_CATALOG,
  type ExerciseDto,
  type MuscleGroup,
  generateUuidV7,
} from '@forja/domain';
import { localDb } from '@/shared/db/client';
import {
  type LocalSyncStatus,
  localExerciseSecondaryMuscles,
  localExercises,
} from '@/shared/db/schema';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';

export interface LocalExerciseRecord extends ExerciseDto {
  syncStatus: LocalSyncStatus;
}

async function loadSecondariesMap(ids: string[]): Promise<Map<string, MuscleGroup[]>> {
  const map = new Map<string, MuscleGroup[]>();
  if (ids.length === 0) {
    return map;
  }

  const rows = await localDb
    .select()
    .from(localExerciseSecondaryMuscles)
    .where(inArray(localExerciseSecondaryMuscles.exerciseId, ids));

  for (const row of rows) {
    const list = map.get(row.exerciseId) ?? [];
    list.push(row.muscleGroup);
    map.set(row.exerciseId, list);
  }
  return map;
}

/**
 * Siembra el catálogo global de 64 ejercicios en SQLite de forma idempotente
 * para que la biblioteca funcione 100% offline desde el primer inicio.
 */
export async function seedDefaultExercisesOffline(): Promise<void> {
  const now = new Date().toISOString();

  for (const item of DEFAULT_EXERCISES_CATALOG) {
    await localDb
      .insert(localExercises)
      .values({
        id: item.id,
        userId: null,
        slug: item.slug,
        name: item.name,
        primaryMuscleGroup: item.primaryMuscleGroup,
        exerciseType: item.exerciseType,
        equipment: item.equipment,
        description: item.description,
        archivedAt: null,
        syncStatus: 'SYNCED',
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: localExercises.id });

    for (const muscleGroup of item.secondaryMuscleGroups) {
      await localDb
        .insert(localExerciseSecondaryMuscles)
        .values({
          exerciseId: item.id,
          muscleGroup,
        })
        .onConflictDoNothing();
    }
  }
}

export async function listExercisesLocal(actorUserId: string): Promise<LocalExerciseRecord[]> {
  const rows = await localDb
    .select()
    .from(localExercises)
    .where(or(isNull(localExercises.userId), eq(localExercises.userId, actorUserId)))
    .orderBy(asc(localExercises.name));

  const secondaries = await loadSecondariesMap(rows.map((row) => row.id));

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    slug: row.slug,
    name: row.name,
    primaryMuscleGroup: row.primaryMuscleGroup,
    secondaryMuscleGroups: secondaries.get(row.id) ?? [],
    exerciseType: row.exerciseType,
    equipment: row.equipment,
    description: row.description,
    archivedAt: row.archivedAt,
    syncStatus: row.syncStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

export async function createCustomExerciseOffline(
  actorUserId: string,
  input: CreateCustomExerciseRequest,
): Promise<LocalExerciseRecord> {
  const now = new Date().toISOString();
  const id = input.id ?? generateUuidV7();

  await localDb.insert(localExercises).values({
    id,
    userId: actorUserId,
    slug: null,
    name: input.name,
    primaryMuscleGroup: input.primaryMuscleGroup,
    exerciseType: input.exerciseType,
    equipment: input.equipment,
    description: input.description ?? null,
    archivedAt: null,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
  });

  if (input.secondaryMuscleGroups.length > 0) {
    await localDb.insert(localExerciseSecondaryMuscles).values(
      input.secondaryMuscleGroups.map((muscleGroup) => ({
        exerciseId: id,
        muscleGroup,
      })),
    );
  }

  const payload: CreateCustomExerciseRequest = {
    ...input,
    id,
  };

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'exercise',
    entityId: id,
    operation: 'CREATE',
    payloadJson: JSON.stringify(payload),
    createdAt: now,
  });

  return {
    id,
    userId: actorUserId,
    slug: null,
    name: input.name,
    primaryMuscleGroup: input.primaryMuscleGroup,
    secondaryMuscleGroups: [...input.secondaryMuscleGroups],
    exerciseType: input.exerciseType,
    equipment: input.equipment,
    description: input.description ?? null,
    archivedAt: null,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
  };
}

export async function archiveCustomExerciseOffline(exerciseId: string): Promise<void> {
  const now = new Date().toISOString();

  await localDb
    .update(localExercises)
    .set({ archivedAt: now, updatedAt: now, syncStatus: 'PENDING' })
    .where(eq(localExercises.id, exerciseId));

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'exercise',
    entityId: exerciseId,
    operation: 'ARCHIVE',
    payloadJson: JSON.stringify({ id: exerciseId }),
    createdAt: now,
  });
}

export async function upsertRemoteExercisesLocal(
  remoteItems: readonly ExerciseDto[],
): Promise<void> {
  for (const item of remoteItems) {
    await localDb
      .insert(localExercises)
      .values({
        id: item.id,
        userId: item.userId,
        slug: item.slug,
        name: item.name,
        primaryMuscleGroup: item.primaryMuscleGroup,
        exerciseType: item.exerciseType,
        equipment: item.equipment,
        description: item.description,
        archivedAt: item.archivedAt,
        syncStatus: 'SYNCED',
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })
      .onConflictDoUpdate({
        target: localExercises.id,
        set: {
          name: item.name,
          primaryMuscleGroup: item.primaryMuscleGroup,
          exerciseType: item.exerciseType,
          equipment: item.equipment,
          description: item.description,
          archivedAt: item.archivedAt,
          syncStatus: 'SYNCED',
          updatedAt: item.updatedAt,
        },
      });

    await localDb
      .delete(localExerciseSecondaryMuscles)
      .where(eq(localExerciseSecondaryMuscles.exerciseId, item.id));

    if (item.secondaryMuscleGroups.length > 0) {
      await localDb.insert(localExerciseSecondaryMuscles).values(
        item.secondaryMuscleGroups.map((muscleGroup) => ({
          exerciseId: item.id,
          muscleGroup,
        })),
      );
    }
  }
}

export async function markExerciseSyncedLocal(exerciseId: string): Promise<void> {
  await localDb
    .update(localExercises)
    .set({ syncStatus: 'SYNCED' })
    .where(eq(localExercises.id, exerciseId));
}

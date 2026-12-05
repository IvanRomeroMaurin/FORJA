import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import {
  type CreateRoutineRequest,
  DEFAULT_ROUTINE_TEMPLATES,
  type RoutineDto,
  generateUuidV7,
} from '@forja/domain';
import { seedDefaultExercisesOffline } from '@/features/exercises';
import { localDb } from '@/shared/db/client';
import {
  type LocalSyncStatus,
  localRoutineDayExercises,
  localRoutineDays,
  localRoutines,
} from '@/shared/db/schema';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';

export interface LocalRoutineRecord extends RoutineDto {
  syncStatus: LocalSyncStatus;
}

export async function seedDefaultRoutineTemplatesOffline(): Promise<void> {
  await seedDefaultExercisesOffline();
  const now = new Date().toISOString();

  for (const template of DEFAULT_ROUTINE_TEMPLATES) {
    await localDb
      .insert(localRoutines)
      .values({
        id: template.id,
        userId: null,
        slug: template.slug,
        name: template.name,
        description: template.description,
        isTemplate: true,
        isActive: false,
        archivedAt: null,
        syncStatus: 'SYNCED',
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: localRoutines.id });

    for (const day of template.days) {
      await localDb
        .insert(localRoutineDays)
        .values({
          id: day.id,
          routineId: template.id,
          name: day.name,
          orderIndex: day.orderIndex,
          scheduledWeekday: null,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: localRoutineDays.id });

      for (const exercise of day.exercises) {
        await localDb
          .insert(localRoutineDayExercises)
          .values({
            id: exercise.id,
            routineDayId: day.id,
            exerciseId: exercise.exerciseId,
            orderIndex: exercise.orderIndex,
            targetSets: exercise.targetSets,
            targetRepsMin: exercise.targetRepsMin,
            targetRepsMax: exercise.targetRepsMax,
            restSeconds: exercise.restSeconds,
            notes: exercise.notes,
          })
          .onConflictDoNothing({ target: localRoutineDayExercises.id });
      }
    }
  }
}

export async function listRoutinesLocal(actorUserId: string): Promise<LocalRoutineRecord[]> {
  const routineRows = await localDb
    .select()
    .from(localRoutines)
    .where(
      and(
        isNull(localRoutines.archivedAt),
        or(eq(localRoutines.isTemplate, true), eq(localRoutines.userId, actorUserId)),
      ),
    )
    .orderBy(desc(localRoutines.isActive), asc(localRoutines.isTemplate), asc(localRoutines.name));

  if (routineRows.length === 0) {
    return [];
  }

  const routineIds = routineRows.map((row) => row.id);
  const dayRows = await localDb
    .select()
    .from(localRoutineDays)
    .where(inArray(localRoutineDays.routineId, routineIds))
    .orderBy(asc(localRoutineDays.orderIndex));

  const dayIds = dayRows.map((day) => day.id);
  const exerciseRows =
    dayIds.length > 0
      ? await localDb
          .select()
          .from(localRoutineDayExercises)
          .where(inArray(localRoutineDayExercises.routineDayId, dayIds))
          .orderBy(asc(localRoutineDayExercises.orderIndex))
      : [];

  const exercisesByDay = new Map<string, typeof exerciseRows>();
  for (const exRow of exerciseRows) {
    const list = exercisesByDay.get(exRow.routineDayId) ?? [];
    list.push(exRow);
    exercisesByDay.set(exRow.routineDayId, list);
  }

  const daysByRoutine = new Map<string, typeof dayRows>();
  for (const dayRow of dayRows) {
    const list = daysByRoutine.get(dayRow.routineId) ?? [];
    list.push(dayRow);
    daysByRoutine.set(dayRow.routineId, list);
  }

  return routineRows.map((row) => ({
    id: row.id,
    userId: row.userId,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isTemplate: row.isTemplate,
    isActive: row.isActive,
    archivedAt: row.archivedAt,
    syncStatus: row.syncStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    days: (daysByRoutine.get(row.id) ?? []).map((day) => ({
      id: day.id,
      routineId: day.routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday ?? null,
      exercises: (exercisesByDay.get(day.id) ?? []).map((ex) => ({
        id: ex.id,
        routineDayId: ex.routineDayId,
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        targetSets: ex.targetSets,
        targetRepsMin: ex.targetRepsMin,
        targetRepsMax: ex.targetRepsMax,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
      })),
    })),
  }));
}

export async function createRoutineOffline(
  actorUserId: string,
  input: CreateRoutineRequest,
): Promise<LocalRoutineRecord> {
  const now = new Date().toISOString();
  const routineId = input.id ?? generateUuidV7();

  if (input.setActive) {
    await localDb
      .update(localRoutines)
      .set({ isActive: false, updatedAt: now })
      .where(and(eq(localRoutines.userId, actorUserId), eq(localRoutines.isActive, true)));
  }

  await localDb.insert(localRoutines).values({
    id: routineId,
    userId: actorUserId,
    slug: null,
    name: input.name,
    description: input.description ?? null,
    isTemplate: false,
    isActive: input.setActive,
    archivedAt: null,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
  });

  const persistedDays = input.days.map((day) => {
    const dayId = day.id ?? generateUuidV7();
    return {
      ...day,
      id: dayId,
      scheduledWeekday: day.scheduledWeekday ?? null,
      exercises: day.exercises.map((exercise) => ({
        ...exercise,
        id: exercise.id ?? generateUuidV7(),
      })),
    };
  });

  for (const day of persistedDays) {
    await localDb.insert(localRoutineDays).values({
      id: day.id,
      routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday,
      createdAt: now,
      updatedAt: now,
    });

    for (const exercise of day.exercises) {
      await localDb.insert(localRoutineDayExercises).values({
        id: exercise.id,
        routineDayId: day.id,
        exerciseId: exercise.exerciseId,
        orderIndex: exercise.orderIndex,
        targetSets: exercise.targetSets,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        restSeconds: exercise.restSeconds,
        notes: exercise.notes ?? null,
      });
    }
  }

  const syncPayload: CreateRoutineRequest = {
    id: routineId,
    name: input.name,
    description: input.description ?? null,
    setActive: input.setActive,
    days: persistedDays,
  };

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'routine',
    entityId: routineId,
    operation: 'CREATE',
    payloadJson: JSON.stringify(syncPayload),
    createdAt: now,
  });

  return {
    id: routineId,
    userId: actorUserId,
    slug: null,
    name: input.name,
    description: input.description ?? null,
    isTemplate: false,
    isActive: input.setActive,
    archivedAt: null,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
    days: persistedDays.map((day) => ({
      id: day.id,
      routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday,
      exercises: day.exercises.map((ex) => ({
        id: ex.id,
        routineDayId: day.id,
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        targetSets: ex.targetSets,
        targetRepsMin: ex.targetRepsMin,
        targetRepsMax: ex.targetRepsMax,
        restSeconds: ex.restSeconds,
        notes: ex.notes ?? null,
      })),
    })),
  };
}

export async function activateRoutineOffline(
  actorUserId: string,
  routineId: string,
): Promise<void> {
  const now = new Date().toISOString();

  await localDb
    .update(localRoutines)
    .set({ isActive: false, updatedAt: now })
    .where(and(eq(localRoutines.userId, actorUserId), eq(localRoutines.isActive, true)));

  await localDb
    .update(localRoutines)
    .set({ isActive: true, syncStatus: 'PENDING', updatedAt: now })
    .where(eq(localRoutines.id, routineId));

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'routine',
    entityId: routineId,
    operation: 'UPDATE',
    payloadJson: JSON.stringify({ action: 'ACTIVATE', routineId }),
    createdAt: now,
  });
}

export async function archiveRoutineOffline(routineId: string): Promise<void> {
  const now = new Date().toISOString();

  await localDb
    .update(localRoutines)
    .set({ archivedAt: now, isActive: false, syncStatus: 'PENDING', updatedAt: now })
    .where(eq(localRoutines.id, routineId));

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'routine',
    entityId: routineId,
    operation: 'ARCHIVE',
    payloadJson: JSON.stringify({ id: routineId }),
    createdAt: now,
  });
}

export async function upsertRemoteRoutinesLocal(items: readonly RoutineDto[]): Promise<void> {
  for (const routine of items) {
    await localDb
      .insert(localRoutines)
      .values({
        id: routine.id,
        userId: routine.userId,
        slug: routine.slug,
        name: routine.name,
        description: routine.description,
        isTemplate: routine.isTemplate,
        isActive: routine.isActive,
        archivedAt: routine.archivedAt,
        syncStatus: 'SYNCED',
        createdAt: routine.createdAt,
        updatedAt: routine.updatedAt,
      })
      .onConflictDoUpdate({
        target: localRoutines.id,
        set: {
          name: routine.name,
          description: routine.description,
          isActive: routine.isActive,
          archivedAt: routine.archivedAt,
          syncStatus: 'SYNCED',
          updatedAt: routine.updatedAt,
        },
      });

    await localDb.delete(localRoutineDays).where(eq(localRoutineDays.routineId, routine.id));

    for (const day of routine.days) {
      await localDb.insert(localRoutineDays).values({
        id: day.id,
        routineId: routine.id,
        name: day.name,
        orderIndex: day.orderIndex,
        scheduledWeekday: day.scheduledWeekday ?? null,
        createdAt: routine.createdAt,
        updatedAt: routine.updatedAt,
      });

      for (const exercise of day.exercises) {
        await localDb.insert(localRoutineDayExercises).values({
          id: exercise.id,
          routineDayId: day.id,
          exerciseId: exercise.exerciseId,
          orderIndex: exercise.orderIndex,
          targetSets: exercise.targetSets,
          targetRepsMin: exercise.targetRepsMin,
          targetRepsMax: exercise.targetRepsMax,
          restSeconds: exercise.restSeconds,
          notes: exercise.notes,
        });
      }
    }
  }
}

export async function getRoutineByIdLocal(routineId: string): Promise<LocalRoutineRecord | null> {
  const [row] = await localDb
    .select()
    .from(localRoutines)
    .where(eq(localRoutines.id, routineId))
    .limit(1);

  if (!row) {
    return null;
  }

  const dayRows = await localDb
    .select()
    .from(localRoutineDays)
    .where(eq(localRoutineDays.routineId, row.id))
    .orderBy(asc(localRoutineDays.orderIndex));

  const dayIds = dayRows.map((day) => day.id);
  const exerciseRows =
    dayIds.length > 0
      ? await localDb
          .select()
          .from(localRoutineDayExercises)
          .where(inArray(localRoutineDayExercises.routineDayId, dayIds))
          .orderBy(asc(localRoutineDayExercises.orderIndex))
      : [];

  const exercisesByDay = new Map<string, typeof exerciseRows>();
  for (const exRow of exerciseRows) {
    const list = exercisesByDay.get(exRow.routineDayId) ?? [];
    list.push(exRow);
    exercisesByDay.set(exRow.routineDayId, list);
  }

  return {
    id: row.id,
    userId: row.userId,
    slug: row.slug,
    name: row.name,
    description: row.description,
    isTemplate: row.isTemplate,
    isActive: row.isActive,
    archivedAt: row.archivedAt,
    syncStatus: row.syncStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    days: dayRows.map((day) => ({
      id: day.id,
      routineId: day.routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday ?? null,
      exercises: (exercisesByDay.get(day.id) ?? []).map((ex) => ({
        id: ex.id,
        routineDayId: ex.routineDayId,
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        targetSets: ex.targetSets,
        targetRepsMin: ex.targetRepsMin,
        targetRepsMax: ex.targetRepsMax,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
      })),
    })),
  };
}

export async function getActiveRoutineLocal(
  actorUserId: string,
): Promise<LocalRoutineRecord | null> {
  const [row] = await localDb
    .select()
    .from(localRoutines)
    .where(
      and(
        eq(localRoutines.userId, actorUserId),
        eq(localRoutines.isActive, true),
        isNull(localRoutines.archivedAt),
      ),
    )
    .limit(1);

  if (!row) {
    return null;
  }
  return getRoutineByIdLocal(row.id);
}

export async function updateRoutineOffline(
  routineId: string,
  input: { name: string; description: string | null; days: CreateRoutineRequest['days'] },
): Promise<void> {
  const now = new Date().toISOString();

  await localDb
    .update(localRoutines)
    .set({
      name: input.name,
      description: input.description,
      syncStatus: 'PENDING',
      updatedAt: now,
    })
    .where(eq(localRoutines.id, routineId));

  await localDb.delete(localRoutineDays).where(eq(localRoutineDays.routineId, routineId));

  const persistedDays = input.days.map((day, dayIndex) => {
    const dayId = day.id ?? generateUuidV7();
    return {
      ...day,
      id: dayId,
      orderIndex: dayIndex,
      scheduledWeekday: day.scheduledWeekday ?? null,
      exercises: day.exercises.map((exercise, exIndex) => ({
        ...exercise,
        id: exercise.id ?? generateUuidV7(),
        orderIndex: exIndex,
      })),
    };
  });

  for (const day of persistedDays) {
    await localDb.insert(localRoutineDays).values({
      id: day.id,
      routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday,
      createdAt: now,
      updatedAt: now,
    });

    for (const exercise of day.exercises) {
      await localDb.insert(localRoutineDayExercises).values({
        id: exercise.id,
        routineDayId: day.id,
        exerciseId: exercise.exerciseId,
        orderIndex: exercise.orderIndex,
        targetSets: exercise.targetSets,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        restSeconds: exercise.restSeconds,
        notes: exercise.notes ?? null,
      });
    }
  }

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'routine',
    entityId: routineId,
    operation: 'UPDATE',
    payloadJson: JSON.stringify({
      action: 'EDIT',
      routineId,
      body: {
        name: input.name,
        description: input.description,
        days: persistedDays,
      },
    }),
    createdAt: now,
  });
}

export async function markRoutineSyncedLocal(routineId: string): Promise<void> {
  await localDb
    .update(localRoutines)
    .set({ syncStatus: 'SYNCED' })
    .where(eq(localRoutines.id, routineId));
}

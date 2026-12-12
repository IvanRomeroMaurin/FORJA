import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import {
  type CreateWorkoutSessionInput,
  type NewPersonalRecordDto,
  type PersonalRecordType,
  type SetType,
  type UpdateWorkoutSessionInput,
  type WorkoutSessionDto,
  type WorkoutSessionStatus,
  calculateSessionEffectiveVolume,
  calculateStrengthCaloriesKcal,
  computeExercisePersonalRecords,
  detectNewPersonalRecords,
  generateUuidV7,
} from '@forja/domain';
import { localDb } from '@/shared/db/client';
import {
  localPersonalRecords,
  localWorkoutSessionExercises,
  localWorkoutSessions,
  localWorkoutSets,
} from '@/shared/db/schema';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import { emitLocalEvent } from '@/shared/lib/local-events';

export interface LocalWorkoutSetRecord {
  id: string;
  setNumber: number;
  setType: SetType;
  weightKg: number;
  reps: number;
  completed: boolean;
  completedAt: string | null;
}

export interface LocalWorkoutExerciseRecord {
  id: string;
  exerciseId: string;
  orderIndex: number;
  restSeconds: number;
  notes: string | null;
  sets: LocalWorkoutSetRecord[];
}

export interface LocalWorkoutSessionRecord {
  id: string;
  userId: string;
  routineId: string | null;
  routineDayId: string | null;
  title: string;
  status: WorkoutSessionStatus;
  startedAt: string;
  finishedAt: string | null;
  durationMinutes: number;
  rpe: number | null;
  bodyWeightKgSnapshot: number | null;
  totalEffectiveVolumeKg: number;
  estimatedCaloriesKcal: number;
  notes: string | null;
  restTimerEndsAt: string | null;
  restTimerDurationSeconds: number | null;
  syncStatus: 'SYNCED' | 'PENDING';
  createdAt: string;
  updatedAt: string;
  exercises: LocalWorkoutExerciseRecord[];
}

export interface LocalPersonalRecord {
  id: string;
  userId: string;
  exerciseId: string;
  recordType: PersonalRecordType;
  value: number;
  workoutSetId: string;
  workoutSessionId: string;
  achievedAt: string;
  updatedAt: string;
}

export interface LocalLastPerformance {
  exerciseId: string;
  finishedAt: string;
  sets: Array<{
    setNumber: number;
    setType: SetType;
    weightKg: number;
    reps: number;
  }>;
}

export interface StartWorkoutSessionLocalInput {
  userId: string;
  title: string;
  routineId?: string | null;
  routineDayId?: string | null;
  bodyWeightKgSnapshot?: number | null;
  initialExercises: Array<{
    exerciseId: string;
    restSeconds: number;
    targetSets: number;
    targetReps: number;
    notes?: string | null;
  }>;
}

export interface CompleteWorkoutSessionLocalInput {
  session: LocalWorkoutSessionRecord;
  rpe: number | null;
  notes: string | null;
  bodyWeightKgSnapshot: number | null;
  startedAt?: string;
  finishedAt?: string;
}

export interface CompleteWorkoutResult {
  session: LocalWorkoutSessionRecord;
  newPersonalRecords: NewPersonalRecordDto[];
}

async function hydrateWorkoutSessions(
  rows: (typeof localWorkoutSessions.$inferSelect)[],
): Promise<LocalWorkoutSessionRecord[]> {
  if (rows.length === 0) {
    return [];
  }

  const sessionIds = rows.map((row) => row.id);
  const exerciseRows = await localDb
    .select()
    .from(localWorkoutSessionExercises)
    .where(inArray(localWorkoutSessionExercises.workoutSessionId, sessionIds))
    .orderBy(asc(localWorkoutSessionExercises.orderIndex));

  const exerciseRowIds = exerciseRows.map((row) => row.id);
  const setRows =
    exerciseRowIds.length > 0
      ? await localDb
          .select()
          .from(localWorkoutSets)
          .where(inArray(localWorkoutSets.workoutSessionExerciseId, exerciseRowIds))
          .orderBy(asc(localWorkoutSets.setNumber))
      : [];

  const setsByExRowId = new Map<string, LocalWorkoutSetRecord[]>();
  for (const s of setRows) {
    const bucket = setsByExRowId.get(s.workoutSessionExerciseId) ?? [];
    bucket.push({
      id: s.id,
      setNumber: s.setNumber,
      setType: s.setType,
      weightKg: s.weightKg,
      reps: s.reps,
      completed: s.completed,
      completedAt: s.completedAt,
    });
    setsByExRowId.set(s.workoutSessionExerciseId, bucket);
  }

  const exercisesBySessionId = new Map<string, LocalWorkoutExerciseRecord[]>();
  for (const ex of exerciseRows) {
    const bucket = exercisesBySessionId.get(ex.workoutSessionId) ?? [];
    bucket.push({
      id: ex.id,
      exerciseId: ex.exerciseId,
      orderIndex: ex.orderIndex,
      restSeconds: ex.restSeconds,
      notes: ex.notes,
      sets: setsByExRowId.get(ex.id) ?? [],
    });
    exercisesBySessionId.set(ex.workoutSessionId, bucket);
  }

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    routineId: row.routineId,
    routineDayId: row.routineDayId,
    title: row.title,
    status: row.status,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    durationMinutes: row.durationMinutes,
    rpe: row.rpe,
    bodyWeightKgSnapshot: row.bodyWeightKgSnapshot,
    totalEffectiveVolumeKg: row.totalEffectiveVolumeKg,
    estimatedCaloriesKcal: row.estimatedCaloriesKcal,
    notes: row.notes,
    restTimerEndsAt: row.restTimerEndsAt,
    restTimerDurationSeconds: row.restTimerDurationSeconds,
    syncStatus: row.syncStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    exercises: exercisesBySessionId.get(row.id) ?? [],
  }));
}

export async function getActiveWorkoutSessionLocal(
  userId: string,
): Promise<LocalWorkoutSessionRecord | null> {
  const rows = await localDb
    .select()
    .from(localWorkoutSessions)
    .where(
      and(eq(localWorkoutSessions.userId, userId), eq(localWorkoutSessions.status, 'IN_PROGRESS')),
    )
    .orderBy(desc(localWorkoutSessions.updatedAt))
    .limit(1);

  const hydrated = await hydrateWorkoutSessions(rows);
  return hydrated[0] ?? null;
}

export async function getWorkoutSessionByIdLocal(
  sessionId: string,
): Promise<LocalWorkoutSessionRecord | null> {
  const rows = await localDb
    .select()
    .from(localWorkoutSessions)
    .where(eq(localWorkoutSessions.id, sessionId))
    .limit(1);

  const hydrated = await hydrateWorkoutSessions(rows);
  return hydrated[0] ?? null;
}

export async function listCompletedWorkoutsLocal(
  userId: string,
  limit = 30,
): Promise<LocalWorkoutSessionRecord[]> {
  const rows = await localDb
    .select()
    .from(localWorkoutSessions)
    .where(
      and(eq(localWorkoutSessions.userId, userId), eq(localWorkoutSessions.status, 'COMPLETED')),
    )
    .orderBy(desc(localWorkoutSessions.finishedAt))
    .limit(limit);

  return hydrateWorkoutSessions(rows);
}

export async function listLocalPersonalRecords(userId: string): Promise<LocalPersonalRecord[]> {
  return localDb
    .select()
    .from(localPersonalRecords)
    .where(eq(localPersonalRecords.userId, userId))
    .orderBy(desc(localPersonalRecords.achievedAt));
}

export async function getLastPerformanceMapLocal(
  userId: string,
  exerciseIds: readonly string[],
): Promise<Map<string, LocalLastPerformance>> {
  const result = new Map<string, LocalLastPerformance>();
  const uniqueIds = Array.from(new Set(exerciseIds));
  if (uniqueIds.length === 0) {
    return result;
  }

  const completed = await listCompletedWorkoutsLocal(userId, 80);
  for (const session of completed) {
    if (!session.finishedAt) {
      continue;
    }
    for (const ex of session.exercises) {
      if (!uniqueIds.includes(ex.exerciseId) || result.has(ex.exerciseId)) {
        continue;
      }
      const doneSets = ex.sets.filter((s) => s.completed);
      if (doneSets.length === 0) {
        continue;
      }
      result.set(ex.exerciseId, {
        exerciseId: ex.exerciseId,
        finishedAt: session.finishedAt,
        sets: doneSets.map((s) => ({
          setNumber: s.setNumber,
          setType: s.setType,
          weightKg: s.weightKg,
          reps: s.reps,
        })),
      });
    }
    if (result.size === uniqueIds.length) {
      break;
    }
  }

  return result;
}

export async function startWorkoutSessionOffline(
  input: StartWorkoutSessionLocalInput,
): Promise<LocalWorkoutSessionRecord> {
  const now = new Date().toISOString();
  const sessionId = generateUuidV7();

  const lastPerfMap = await getLastPerformanceMapLocal(
    input.userId,
    input.initialExercises.map((e) => e.exerciseId),
  );

  const exercises: LocalWorkoutExerciseRecord[] = input.initialExercises.map((ex, idx) => {
    const lastPerf = lastPerfMap.get(ex.exerciseId);
    const sets: LocalWorkoutSetRecord[] = Array.from({ length: Math.max(1, ex.targetSets) }).map(
      (_, setIdx) => {
        const refSet = lastPerf?.sets[setIdx] ?? lastPerf?.sets[lastPerf.sets.length - 1];
        return {
          id: generateUuidV7(),
          setNumber: setIdx + 1,
          setType: 'EFECTIVA',
          weightKg: refSet ? refSet.weightKg : 0,
          reps: refSet ? refSet.reps : ex.targetReps,
          completed: false,
          completedAt: null,
        };
      },
    );

    return {
      id: generateUuidV7(),
      exerciseId: ex.exerciseId,
      orderIndex: idx,
      restSeconds: ex.restSeconds,
      notes: ex.notes ?? null,
      sets,
    };
  });

  const session: LocalWorkoutSessionRecord = {
    id: sessionId,
    userId: input.userId,
    routineId: input.routineId ?? null,
    routineDayId: input.routineDayId ?? null,
    title: input.title,
    status: 'IN_PROGRESS',
    startedAt: now,
    finishedAt: null,
    durationMinutes: 0,
    rpe: null,
    bodyWeightKgSnapshot: input.bodyWeightKgSnapshot ?? null,
    totalEffectiveVolumeKg: 0,
    estimatedCaloriesKcal: 0,
    notes: null,
    restTimerEndsAt: null,
    restTimerDurationSeconds: null,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
    exercises,
  };

  await persistLiveWorkoutDraftLocal(session);
  return session;
}

// Serializa escrituras de borrador para evitar carreras entre pulsaciones rápidas de teclado.
let draftPersistQueue: Promise<void> = Promise.resolve();

async function deleteSessionChildrenLocal(sessionId: string): Promise<void> {
  const existingExercises = await localDb
    .select({ id: localWorkoutSessionExercises.id })
    .from(localWorkoutSessionExercises)
    .where(eq(localWorkoutSessionExercises.workoutSessionId, sessionId));

  const exIds = existingExercises.map((row) => row.id);
  if (exIds.length > 0) {
    await localDb
      .delete(localWorkoutSets)
      .where(inArray(localWorkoutSets.workoutSessionExerciseId, exIds));
  }

  await localDb
    .delete(localWorkoutSessionExercises)
    .where(eq(localWorkoutSessionExercises.workoutSessionId, sessionId));
}

/**
 * Persiste el borrador completo en SQLite de forma inmediata y serializada en cada cambio
 * para garantizar recuperación sin pérdida de datos si el SO cierra la app.
 */
export function persistLiveWorkoutDraftLocal(session: LocalWorkoutSessionRecord): Promise<void> {
  const task = draftPersistQueue.then(async () => {
    const now = new Date().toISOString();

    await localDb
      .insert(localWorkoutSessions)
      .values({
        id: session.id,
        userId: session.userId,
        routineId: session.routineId,
        routineDayId: session.routineDayId,
        title: session.title,
        status: session.status,
        startedAt: session.startedAt,
        finishedAt: session.finishedAt,
        durationMinutes: session.durationMinutes,
        rpe: session.rpe,
        bodyWeightKgSnapshot: session.bodyWeightKgSnapshot,
        totalEffectiveVolumeKg: session.totalEffectiveVolumeKg,
        estimatedCaloriesKcal: session.estimatedCaloriesKcal,
        notes: session.notes,
        restTimerEndsAt: session.restTimerEndsAt,
        restTimerDurationSeconds: session.restTimerDurationSeconds,
        syncStatus: session.syncStatus,
        createdAt: session.createdAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: localWorkoutSessions.id,
        set: {
          title: session.title,
          status: session.status,
          startedAt: session.startedAt,
          finishedAt: session.finishedAt,
          durationMinutes: session.durationMinutes,
          rpe: session.rpe,
          bodyWeightKgSnapshot: session.bodyWeightKgSnapshot,
          totalEffectiveVolumeKg: session.totalEffectiveVolumeKg,
          estimatedCaloriesKcal: session.estimatedCaloriesKcal,
          notes: session.notes,
          restTimerEndsAt: session.restTimerEndsAt,
          restTimerDurationSeconds: session.restTimerDurationSeconds,
          syncStatus: session.syncStatus,
          updatedAt: now,
        },
      });

    await deleteSessionChildrenLocal(session.id);

    for (const [exIdx, ex] of session.exercises.entries()) {
      await localDb
        .insert(localWorkoutSessionExercises)
        .values({
          id: ex.id,
          workoutSessionId: session.id,
          exerciseId: ex.exerciseId,
          orderIndex: exIdx,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
        })
        .onConflictDoUpdate({
          target: localWorkoutSessionExercises.id,
          set: {
            workoutSessionId: session.id,
            exerciseId: ex.exerciseId,
            orderIndex: exIdx,
            restSeconds: ex.restSeconds,
            notes: ex.notes,
          },
        });

      for (const [setIdx, s] of ex.sets.entries()) {
        await localDb
          .insert(localWorkoutSets)
          .values({
            id: s.id,
            workoutSessionExerciseId: ex.id,
            setNumber: setIdx + 1,
            setType: s.setType,
            weightKg: s.weightKg,
            reps: Math.max(1, s.reps),
            completed: s.completed,
            completedAt: s.completedAt,
          })
          .onConflictDoUpdate({
            target: localWorkoutSets.id,
            set: {
              workoutSessionExerciseId: ex.id,
              setNumber: setIdx + 1,
              setType: s.setType,
              weightKg: s.weightKg,
              reps: Math.max(1, s.reps),
              completed: s.completed,
              completedAt: s.completedAt,
            },
          });
      }
    }
  });

  // Mantiene viva la cadena aunque una escritura puntual falle.
  draftPersistQueue = task.catch(() => undefined);
  return task;
}

export async function discardActiveWorkoutLocal(sessionId: string): Promise<void> {
  await draftPersistQueue;
  await deleteSessionChildrenLocal(sessionId);
  await localDb.delete(localWorkoutSessions).where(eq(localWorkoutSessions.id, sessionId));
}

export async function recalculateLocalPersonalRecords(
  userId: string,
  affectedExerciseIds: readonly string[],
): Promise<void> {
  const uniqueIds = Array.from(new Set(affectedExerciseIds));
  if (uniqueIds.length === 0) {
    return;
  }

  await localDb
    .delete(localPersonalRecords)
    .where(
      and(
        eq(localPersonalRecords.userId, userId),
        inArray(localPersonalRecords.exerciseId, uniqueIds),
      ),
    );

  const completedSessions = await listCompletedWorkoutsLocal(userId, 500);
  const setsByExercise = new Map<
    string,
    Array<{
      id: string;
      weightKg: number;
      reps: number;
      setType: SetType;
      completed: boolean;
      workoutSessionId: string;
      achievedAt: string;
    }>
  >();

  for (const session of completedSessions) {
    const achievedAt = session.finishedAt ?? session.updatedAt;
    for (const ex of session.exercises) {
      if (!uniqueIds.includes(ex.exerciseId)) {
        continue;
      }
      const bucket = setsByExercise.get(ex.exerciseId) ?? [];
      for (const s of ex.sets) {
        bucket.push({
          id: s.id,
          weightKg: s.weightKg,
          reps: s.reps,
          setType: s.setType,
          completed: s.completed,
          workoutSessionId: session.id,
          achievedAt,
        });
      }
      setsByExercise.set(ex.exerciseId, bucket);
    }
  }

  const now = new Date().toISOString();

  for (const exerciseId of uniqueIds) {
    const rows = setsByExercise.get(exerciseId) ?? [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    const best = computeExercisePersonalRecords(rows);

    if (best.maxWeight) {
      const meta = byId.get(best.maxWeight.setId);
      if (meta) {
        await localDb.insert(localPersonalRecords).values({
          id: generateUuidV7(),
          userId,
          exerciseId,
          recordType: 'MAX_WEIGHT',
          value: best.maxWeight.value,
          workoutSetId: meta.id,
          workoutSessionId: meta.workoutSessionId,
          achievedAt: meta.achievedAt,
          updatedAt: now,
        });
      }
    }

    if (best.maxEstimated1Rm) {
      const meta = byId.get(best.maxEstimated1Rm.setId);
      if (meta) {
        await localDb.insert(localPersonalRecords).values({
          id: generateUuidV7(),
          userId,
          exerciseId,
          recordType: 'MAX_ESTIMATED_1RM',
          value: best.maxEstimated1Rm.value,
          workoutSetId: meta.id,
          workoutSessionId: meta.workoutSessionId,
          achievedAt: meta.achievedAt,
          updatedAt: now,
        });
      }
    }
  }
}

export async function completeWorkoutSessionOffline(
  input: CompleteWorkoutSessionLocalInput,
): Promise<CompleteWorkoutResult> {
  const startedAt = input.startedAt ?? input.session.startedAt;
  const finishedAt = input.finishedAt ?? new Date().toISOString();
  const durationMinutes = Math.max(
    1,
    Math.round((new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 60_000),
  );

  const normalizedExercises: LocalWorkoutExerciseRecord[] = input.session.exercises.map(
    (ex, exIdx) => ({
      ...ex,
      orderIndex: exIdx,
      sets: ex.sets.map((s, sIdx) => ({
        ...s,
        setNumber: sIdx + 1,
        reps: Math.max(1, s.reps),
      })),
    }),
  );

  const allSets = normalizedExercises.flatMap((ex) => ex.sets);
  const totalEffectiveVolumeKg = calculateSessionEffectiveVolume(allSets);
  const bodyWeightKgSnapshot = input.bodyWeightKgSnapshot ?? input.session.bodyWeightKgSnapshot;
  const estimatedCaloriesKcal =
    bodyWeightKgSnapshot !== null && bodyWeightKgSnapshot > 0
      ? calculateStrengthCaloriesKcal({
          weightKg: bodyWeightKgSnapshot,
          durationMinutes,
          rpe: input.rpe,
        })
      : 0;

  const exerciseIds = Array.from(new Set(normalizedExercises.map((ex) => ex.exerciseId)));
  const existingPrRows = await listLocalPersonalRecords(input.session.userId);
  const newPersonalRecords: NewPersonalRecordDto[] = [];

  for (const exerciseId of exerciseIds) {
    const prevMaxWeight = existingPrRows.find(
      (r) => r.exerciseId === exerciseId && r.recordType === 'MAX_WEIGHT',
    );
    const prevMax1Rm = existingPrRows.find(
      (r) => r.exerciseId === exerciseId && r.recordType === 'MAX_ESTIMATED_1RM',
    );

    const sessionSets = normalizedExercises
      .filter((ex) => ex.exerciseId === exerciseId)
      .flatMap((ex) => ex.sets);

    const detected = detectNewPersonalRecords(
      {
        maxWeight: prevMaxWeight
          ? { value: prevMaxWeight.value, setId: prevMaxWeight.workoutSetId }
          : null,
        maxEstimated1Rm: prevMax1Rm
          ? { value: prevMax1Rm.value, setId: prevMax1Rm.workoutSetId }
          : null,
      },
      sessionSets,
    );

    for (const pr of detected) {
      newPersonalRecords.push({
        exerciseId,
        recordType: pr.type,
        value: pr.value,
        previousValue: pr.previousValue,
        workoutSetId: pr.setId,
      });
    }
  }

  const completedSession: LocalWorkoutSessionRecord = {
    ...input.session,
    status: 'COMPLETED',
    startedAt,
    finishedAt,
    durationMinutes,
    rpe: input.rpe,
    bodyWeightKgSnapshot,
    totalEffectiveVolumeKg,
    estimatedCaloriesKcal,
    notes: input.notes,
    restTimerEndsAt: null,
    restTimerDurationSeconds: null,
    syncStatus: 'PENDING',
    updatedAt: finishedAt,
    exercises: normalizedExercises,
  };

  await persistLiveWorkoutDraftLocal(completedSession);
  await recalculateLocalPersonalRecords(input.session.userId, exerciseIds);

  const syncPayload: CreateWorkoutSessionInput = {
    id: completedSession.id,
    routineId: completedSession.routineId,
    routineDayId: completedSession.routineDayId,
    title: completedSession.title,
    startedAt: completedSession.startedAt,
    finishedAt,
    rpe: completedSession.rpe,
    notes: completedSession.notes,
    exercises: normalizedExercises.map((ex) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      orderIndex: ex.orderIndex,
      restSeconds: ex.restSeconds,
      notes: ex.notes,
      sets: ex.sets.map((s) => ({
        id: s.id,
        setNumber: s.setNumber,
        setType: s.setType,
        weightKg: s.weightKg,
        reps: s.reps,
        completed: s.completed,
        completedAt: s.completedAt,
      })),
    })),
  };

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'workout_session',
    entityId: completedSession.id,
    operation: 'CREATE',
    payloadJson: JSON.stringify(syncPayload),
    createdAt: finishedAt,
  });

  emitLocalEvent('activity-updated');

  return { session: completedSession, newPersonalRecords };
}

export async function updateCompletedWorkoutOffline(
  session: LocalWorkoutSessionRecord,
): Promise<LocalWorkoutSessionRecord> {
  const existing = await getWorkoutSessionByIdLocal(session.id);
  const oldExerciseIds = existing ? existing.exercises.map((e) => e.exerciseId) : [];

  const finishedAt = session.finishedAt ?? new Date().toISOString();
  const durationMinutes = Math.max(
    0,
    Math.round((new Date(finishedAt).getTime() - new Date(session.startedAt).getTime()) / 60_000),
  );
  const normalizedExercises = session.exercises.map((ex, exIdx) => ({
    ...ex,
    orderIndex: exIdx,
    sets: ex.sets.map((s, sIdx) => ({
      ...s,
      setNumber: sIdx + 1,
      reps: Math.max(1, s.reps),
    })),
  }));

  const totalEffectiveVolumeKg = calculateSessionEffectiveVolume(
    normalizedExercises.flatMap((ex) => ex.sets),
  );
  const estimatedCaloriesKcal =
    session.bodyWeightKgSnapshot !== null && session.bodyWeightKgSnapshot > 0
      ? calculateStrengthCaloriesKcal({
          weightKg: session.bodyWeightKgSnapshot,
          durationMinutes,
          rpe: session.rpe,
        })
      : 0;

  const updated: LocalWorkoutSessionRecord = {
    ...session,
    finishedAt,
    durationMinutes,
    totalEffectiveVolumeKg,
    estimatedCaloriesKcal,
    syncStatus: 'PENDING',
    updatedAt: new Date().toISOString(),
    exercises: normalizedExercises,
  };

  await persistLiveWorkoutDraftLocal(updated);
  const affectedExerciseIds = Array.from(
    new Set([...oldExerciseIds, ...normalizedExercises.map((e) => e.exerciseId)]),
  );
  await recalculateLocalPersonalRecords(session.userId, affectedExerciseIds);

  const payload: UpdateWorkoutSessionInput = {
    title: updated.title,
    startedAt: updated.startedAt,
    finishedAt,
    rpe: updated.rpe,
    notes: updated.notes,
    exercises: normalizedExercises.map((ex) => ({
      id: ex.id,
      exerciseId: ex.exerciseId,
      orderIndex: ex.orderIndex,
      restSeconds: ex.restSeconds,
      notes: ex.notes,
      sets: ex.sets.map((s) => ({
        id: s.id,
        setNumber: s.setNumber,
        setType: s.setType,
        weightKg: s.weightKg,
        reps: s.reps,
        completed: s.completed,
        completedAt: s.completedAt,
      })),
    })),
  };

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'workout_session',
    entityId: updated.id,
    operation: 'UPDATE',
    payloadJson: JSON.stringify(payload),
    createdAt: updated.updatedAt,
  });

  emitLocalEvent('activity-updated');

  return updated;
}

export async function deleteCompletedWorkoutOffline(
  userId: string,
  sessionId: string,
): Promise<void> {
  await draftPersistQueue;
  const existing = await getWorkoutSessionByIdLocal(sessionId);
  const affectedExerciseIds = existing ? existing.exercises.map((e) => e.exerciseId) : [];

  await deleteSessionChildrenLocal(sessionId);
  await localDb.delete(localWorkoutSessions).where(eq(localWorkoutSessions.id, sessionId));
  await recalculateLocalPersonalRecords(userId, affectedExerciseIds);

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'workout_session',
    entityId: sessionId,
    operation: 'DELETE',
    payloadJson: JSON.stringify({ id: sessionId }),
    createdAt: new Date().toISOString(),
  });

  emitLocalEvent('activity-updated');
}

export async function markWorkoutSyncedLocal(sessionId: string): Promise<void> {
  await localDb
    .update(localWorkoutSessions)
    .set({ syncStatus: 'SYNCED', updatedAt: new Date().toISOString() })
    .where(eq(localWorkoutSessions.id, sessionId));
}

export async function upsertWorkoutsFromServer(
  userId: string,
  serverSessions: readonly WorkoutSessionDto[],
): Promise<void> {
  const affectedExerciseIds = new Set<string>();

  for (const dto of serverSessions) {
    const existing = await getWorkoutSessionByIdLocal(dto.id);
    if (existing && existing.syncStatus === 'PENDING') {
      continue;
    }

    const mapped: LocalWorkoutSessionRecord = {
      id: dto.id,
      userId: dto.userId,
      routineId: dto.routineId,
      routineDayId: dto.routineDayId,
      title: dto.title,
      status: 'COMPLETED',
      startedAt: dto.startedAt,
      finishedAt: dto.finishedAt,
      durationMinutes: dto.durationMinutes,
      rpe: dto.rpe,
      bodyWeightKgSnapshot: dto.bodyWeightKgSnapshot,
      totalEffectiveVolumeKg: dto.totalEffectiveVolumeKg,
      estimatedCaloriesKcal: dto.estimatedCaloriesKcal,
      notes: dto.notes,
      restTimerEndsAt: null,
      restTimerDurationSeconds: null,
      syncStatus: 'SYNCED',
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      exercises: dto.exercises.map((ex) => {
        affectedExerciseIds.add(ex.exerciseId);
        return {
          id: ex.id,
          exerciseId: ex.exerciseId,
          orderIndex: ex.orderIndex,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
          sets: ex.sets.map((s) => ({
            id: s.id,
            setNumber: s.setNumber,
            setType: s.setType,
            weightKg: s.weightKg,
            reps: s.reps,
            completed: s.completed,
            completedAt: s.completedAt,
          })),
        };
      }),
    };

    await persistLiveWorkoutDraftLocal(mapped);
  }

  if (affectedExerciseIds.size > 0) {
    await recalculateLocalPersonalRecords(userId, Array.from(affectedExerciseIds));
  }
}

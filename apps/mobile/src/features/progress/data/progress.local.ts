import { and, eq, inArray } from 'drizzle-orm';
import { buildExerciseProgress, computeExercisePersonalRecords } from '@forja/domain';
import { localDb } from '@/shared/db/client';
import {
  localCardioSessions,
  localDailyStepLogs,
  localExercises,
  localPersonalRecords,
  localWorkoutSessionExercises,
  localWorkoutSessions,
  localWorkoutSets,
} from '@/shared/db/schema';
import { toLocalDateKey } from '@/shared/lib/format';
import type { ActivitySnapshot, ExerciseWithRecords } from './progress.types';

/**
 * Todo el historial del usuario en una sola lectura. Son pocas filas por usuario y la racha
 * necesita mirar hacia atrás sin límite, así que no vale la pena paginar ni cachear.
 * Los días se resuelven en hora LOCAL del teléfono, igual que los pasos.
 */
export async function loadActivitySnapshot(userId: string): Promise<ActivitySnapshot> {
  const [workoutRows, cardioRows, stepRows] = await Promise.all([
    localDb
      .select()
      .from(localWorkoutSessions)
      .where(
        and(eq(localWorkoutSessions.userId, userId), eq(localWorkoutSessions.status, 'COMPLETED')),
      ),
    localDb
      .select()
      .from(localCardioSessions)
      .where(
        and(eq(localCardioSessions.userId, userId), eq(localCardioSessions.status, 'COMPLETED')),
      ),
    localDb.select().from(localDailyStepLogs).where(eq(localDailyStepLogs.userId, userId)),
  ]);

  return {
    workouts: workoutRows
      .filter((row) => row.finishedAt !== null)
      .map((row) => ({
        id: row.id,
        title: row.title,
        dateKey: toLocalDateKey(new Date(row.finishedAt as string)),
        durationMinutes: row.durationMinutes,
        volumeKg: row.totalEffectiveVolumeKg,
        caloriesKcal: row.estimatedCaloriesKcal,
        syncStatus: row.syncStatus,
      })),
    cardio: cardioRows.map((row) => ({
      id: row.id,
      discipline: row.discipline,
      dateKey: toLocalDateKey(new Date(row.startedAt)),
      durationSeconds: row.durationSeconds,
      distanceKm: row.distanceKm,
      caloriesKcal: row.estimatedCaloriesKcal,
      syncStatus: row.syncStatus,
    })),
    stepLogs: stepRows.map((row) => ({
      date: row.date,
      steps: row.steps,
      distanceKm: row.distanceKm,
      caloriesKcal: row.estimatedCaloriesKcal,
    })),
  };
}

export async function listExercisesWithRecordsLocal(
  userId: string,
): Promise<ExerciseWithRecords[]> {
  const records = await localDb
    .select()
    .from(localPersonalRecords)
    .where(eq(localPersonalRecords.userId, userId));
  if (records.length === 0) {
    return [];
  }

  const exerciseIds = [...new Set(records.map((record) => record.exerciseId))];
  const exercises = await localDb
    .select({ id: localExercises.id, name: localExercises.name })
    .from(localExercises)
    .where(inArray(localExercises.id, exerciseIds));
  const nameById = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));

  return exerciseIds
    .map((exerciseId) => {
      const own = records.filter((record) => record.exerciseId === exerciseId);
      const value = (type: string) => own.find((record) => record.recordType === type)?.value ?? 0;
      return {
        exerciseId,
        name: nameById.get(exerciseId) ?? 'Ejercicio',
        bestWeightKg: value('MAX_WEIGHT'),
        bestEstimated1Rm: value('MAX_ESTIMATED_1RM'),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function getExerciseProgressLocal(userId: string, exerciseId: string) {
  const rows = await localDb
    .select({
      setId: localWorkoutSets.id,
      weightKg: localWorkoutSets.weightKg,
      reps: localWorkoutSets.reps,
      setType: localWorkoutSets.setType,
      completed: localWorkoutSets.completed,
      sessionId: localWorkoutSessions.id,
      finishedAt: localWorkoutSessions.finishedAt,
    })
    .from(localWorkoutSets)
    .innerJoin(
      localWorkoutSessionExercises,
      eq(localWorkoutSets.workoutSessionExerciseId, localWorkoutSessionExercises.id),
    )
    .innerJoin(
      localWorkoutSessions,
      eq(localWorkoutSessionExercises.workoutSessionId, localWorkoutSessions.id),
    )
    .where(
      and(
        eq(localWorkoutSessions.userId, userId),
        eq(localWorkoutSessions.status, 'COMPLETED'),
        eq(localWorkoutSessionExercises.exerciseId, exerciseId),
      ),
    );

  const sets = rows
    .filter((row) => row.finishedAt !== null)
    .map((row) => ({
      id: row.setId,
      weightKg: row.weightKg,
      reps: row.reps,
      setType: row.setType,
      completed: row.completed,
      workoutSessionId: row.sessionId,
      dateKey: toLocalDateKey(new Date(row.finishedAt as string)),
    }));

  return {
    points: buildExerciseProgress(sets),
    records: computeExercisePersonalRecords(sets),
  };
}

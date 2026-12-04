import {
  computeExercisePersonalRecords,
  generateUuidV7,
  type ExercisePersonalRecords,
} from '@forja/domain';
import type { PersonalRecordEntity } from '../../domain/entities/personal-record.entity';
import type {
  HistoricalExerciseSet,
  IWorkoutRepository,
  UpsertPersonalRecordInput,
} from '../../domain/ports/workout-repository.port';

export function groupExistingPersonalRecords(
  records: readonly PersonalRecordEntity[],
): Map<string, ExercisePersonalRecords> {
  const map = new Map<string, ExercisePersonalRecords>();

  for (const record of records) {
    const current = map.get(record.exerciseId) ?? { maxWeight: null, maxEstimated1Rm: null };
    if (record.recordType === 'MAX_WEIGHT') {
      current.maxWeight = { value: record.value, setId: record.workoutSetId };
    } else if (record.recordType === 'MAX_ESTIMATED_1RM') {
      current.maxEstimated1Rm = { value: record.value, setId: record.workoutSetId };
    }
    map.set(record.exerciseId, current);
  }

  return map;
}

/**
 * Recalcula de forma determinista los PRs (MAX_WEIGHT y MAX_ESTIMATED_1RM) de los
 * ejercicios afectados a partir de todas las series completadas vigentes del usuario.
 * Debe ejecutarse dentro de la misma transacción IUnitOfWork que el guardado/edición/borrado.
 */
export async function recalculatePersonalRecordsForExercises(
  workoutRepo: IWorkoutRepository,
  userId: string,
  affectedExerciseIds: readonly string[],
): Promise<void> {
  const uniqueIds = Array.from(new Set(affectedExerciseIds));
  if (uniqueIds.length === 0) {
    return;
  }

  const allSets = await workoutRepo.listSetsByUserAndExercises(userId, uniqueIds);
  const setsByExercise = new Map<string, HistoricalExerciseSet[]>();
  const setMetaById = new Map<string, HistoricalExerciseSet>();

  for (const row of allSets) {
    const bucket = setsByExercise.get(row.exerciseId) ?? [];
    bucket.push(row);
    setsByExercise.set(row.exerciseId, bucket);
    setMetaById.set(row.setId, row);
  }

  const nextRecords: UpsertPersonalRecordInput[] = [];

  for (const exerciseId of uniqueIds) {
    const exerciseSets = setsByExercise.get(exerciseId) ?? [];
    const best = computeExercisePersonalRecords(
      exerciseSets.map((row) => ({
        id: row.setId,
        weightKg: row.weightKg,
        reps: row.reps,
        setType: row.setType,
        completed: row.completed,
      })),
    );

    if (best.maxWeight) {
      const meta = setMetaById.get(best.maxWeight.setId);
      if (meta) {
        nextRecords.push({
          id: generateUuidV7(),
          userId,
          exerciseId,
          recordType: 'MAX_WEIGHT',
          value: best.maxWeight.value,
          workoutSetId: meta.setId,
          workoutSessionId: meta.workoutSessionId,
          achievedAt: meta.achievedAt,
        });
      }
    }

    if (best.maxEstimated1Rm) {
      const meta = setMetaById.get(best.maxEstimated1Rm.setId);
      if (meta) {
        nextRecords.push({
          id: generateUuidV7(),
          userId,
          exerciseId,
          recordType: 'MAX_ESTIMATED_1RM',
          value: best.maxEstimated1Rm.value,
          workoutSetId: meta.setId,
          workoutSessionId: meta.workoutSessionId,
          achievedAt: meta.achievedAt,
        });
      }
    }
  }

  await workoutRepo.replacePersonalRecordsForExercises(userId, uniqueIds, nextRecords);
}

import type { PersonalRecordType, SetType } from '@forja/domain';
import type {
  PersonalRecordRow,
  WorkoutSessionExerciseRow,
  WorkoutSessionRow,
  WorkoutSetRow,
} from '../../../../database/schema/workouts.schema';
import { PersonalRecordEntity } from '../../domain/entities/personal-record.entity';
import { WorkoutSessionExerciseEntity } from '../../domain/entities/workout-session-exercise.entity';
import { WorkoutSessionEntity } from '../../domain/entities/workout-session.entity';
import { WorkoutSetEntity } from '../../domain/entities/workout-set.entity';

export function mapWorkoutSetRow(row: WorkoutSetRow): WorkoutSetEntity {
  return new WorkoutSetEntity(
    row.id,
    row.setNumber,
    row.setType as SetType,
    Number(row.weightKg),
    row.reps,
    row.completed,
    row.completedAt,
  );
}

export function mapWorkoutSessionExerciseRow(
  row: WorkoutSessionExerciseRow,
  sets: readonly WorkoutSetEntity[],
): WorkoutSessionExerciseEntity {
  return new WorkoutSessionExerciseEntity(
    row.id,
    row.exerciseId,
    row.orderIndex,
    row.restSeconds,
    row.notes,
    sets,
  );
}

export function mapWorkoutSessionRow(
  row: WorkoutSessionRow,
  exercises: readonly WorkoutSessionExerciseEntity[],
): WorkoutSessionEntity {
  return new WorkoutSessionEntity(
    row.id,
    row.userId,
    row.routineId,
    row.routineDayId,
    row.title,
    row.startedAt,
    row.finishedAt,
    row.durationMinutes,
    row.rpe,
    row.bodyWeightKgSnapshot !== null ? Number(row.bodyWeightKgSnapshot) : null,
    Number(row.totalEffectiveVolumeKg),
    row.estimatedCaloriesKcal,
    row.notes,
    exercises,
    row.createdAt,
    row.updatedAt,
  );
}

export function mapPersonalRecordRow(row: PersonalRecordRow): PersonalRecordEntity {
  return new PersonalRecordEntity(
    row.id,
    row.userId,
    row.exerciseId,
    row.recordType as PersonalRecordType,
    Number(row.value),
    row.workoutSetId,
    row.workoutSessionId,
    row.achievedAt,
    row.updatedAt,
  );
}

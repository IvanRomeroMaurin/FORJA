import type {
  ExerciseLastPerformanceDto,
  PersonalRecordDto,
  WorkoutSessionDto,
} from '@forja/domain';
import type { PersonalRecordEntity } from '../../domain/entities/personal-record.entity';
import type { WorkoutSessionEntity } from '../../domain/entities/workout-session.entity';
import type { LastExercisePerformanceRecord } from '../../domain/ports/workout-repository.port';

export function toWorkoutSessionDto(entity: WorkoutSessionEntity): WorkoutSessionDto {
  return {
    id: entity.id,
    userId: entity.userId,
    routineId: entity.routineId,
    routineDayId: entity.routineDayId,
    title: entity.title,
    startedAt: entity.startedAt.toISOString(),
    finishedAt: entity.finishedAt.toISOString(),
    durationMinutes: entity.durationMinutes,
    rpe: entity.rpe,
    bodyWeightKgSnapshot: entity.bodyWeightKgSnapshot,
    totalEffectiveVolumeKg: entity.totalEffectiveVolumeKg,
    estimatedCaloriesKcal: entity.estimatedCaloriesKcal,
    notes: entity.notes,
    exercises: entity.exercises.map((ex) => ({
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
        completedAt: s.completedAt ? s.completedAt.toISOString() : null,
      })),
    })),
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

export function toPersonalRecordDto(entity: PersonalRecordEntity): PersonalRecordDto {
  return {
    id: entity.id,
    exerciseId: entity.exerciseId,
    recordType: entity.recordType,
    value: entity.value,
    workoutSetId: entity.workoutSetId,
    workoutSessionId: entity.workoutSessionId,
    achievedAt: entity.achievedAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

export function toExerciseLastPerformanceDto(
  record: LastExercisePerformanceRecord,
): ExerciseLastPerformanceDto {
  return {
    exerciseId: record.exerciseId,
    workoutSessionId: record.workoutSessionId,
    finishedAt: record.finishedAt.toISOString(),
    sets: record.sets,
  };
}

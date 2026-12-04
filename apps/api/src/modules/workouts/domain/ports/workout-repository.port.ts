import type { PersonalRecordType, SetType } from '@forja/domain';
import type { PersonalRecordEntity } from '../entities/personal-record.entity';
import type { WorkoutSessionEntity } from '../entities/workout-session.entity';

export const WORKOUT_REPOSITORY = Symbol('WORKOUT_REPOSITORY');

export interface HistoricalExerciseSet {
  setId: string;
  exerciseId: string;
  workoutSessionId: string;
  achievedAt: Date;
  weightKg: number;
  reps: number;
  setType: SetType;
  completed: boolean;
}

export interface UpsertPersonalRecordInput {
  id: string;
  userId: string;
  exerciseId: string;
  recordType: PersonalRecordType;
  value: number;
  workoutSetId: string;
  workoutSessionId: string;
  achievedAt: Date;
}

export interface LastExercisePerformanceRecord {
  exerciseId: string;
  workoutSessionId: string;
  finishedAt: Date;
  sets: Array<{
    setNumber: number;
    setType: SetType;
    weightKg: number;
    reps: number;
  }>;
}

export interface SaveWorkoutSessionRecord {
  id: string;
  userId: string;
  routineId: string | null;
  routineDayId: string | null;
  title: string;
  startedAt: Date;
  finishedAt: Date;
  durationMinutes: number;
  rpe: number | null;
  bodyWeightKgSnapshot: number | null;
  totalEffectiveVolumeKg: number;
  estimatedCaloriesKcal: number;
  notes: string | null;
  exercises: Array<{
    id: string;
    exerciseId: string;
    orderIndex: number;
    restSeconds: number;
    notes: string | null;
    sets: Array<{
      id: string;
      setNumber: number;
      setType: SetType;
      weightKg: number;
      reps: number;
      completed: boolean;
      completedAt: Date | null;
    }>;
  }>;
}

export interface IWorkoutRepository {
  findById(sessionId: string): Promise<WorkoutSessionEntity | null>;
  listByUser(userId: string, limit: number, offset: number): Promise<WorkoutSessionEntity[]>;
  create(record: SaveWorkoutSessionRecord): Promise<WorkoutSessionEntity>;
  update(record: SaveWorkoutSessionRecord): Promise<WorkoutSessionEntity>;
  deleteById(sessionId: string): Promise<void>;
  listPersonalRecordsByUser(
    userId: string,
    exerciseIds?: readonly string[],
  ): Promise<PersonalRecordEntity[]>;
  listSetsByUserAndExercises(
    userId: string,
    exerciseIds: readonly string[],
  ): Promise<HistoricalExerciseSet[]>;
  replacePersonalRecordsForExercises(
    userId: string,
    exerciseIds: readonly string[],
    records: readonly UpsertPersonalRecordInput[],
  ): Promise<void>;
  findLastPerformanceForExercise(
    userId: string,
    exerciseId: string,
  ): Promise<LastExercisePerformanceRecord | null>;
}

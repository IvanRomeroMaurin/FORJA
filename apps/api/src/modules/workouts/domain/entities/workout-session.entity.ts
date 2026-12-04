import type { WorkoutSessionExerciseEntity } from './workout-session-exercise.entity';

export class WorkoutSessionEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly routineId: string | null,
    public readonly routineDayId: string | null,
    public readonly title: string,
    public readonly startedAt: Date,
    public readonly finishedAt: Date,
    public readonly durationMinutes: number,
    public readonly rpe: number | null,
    public readonly bodyWeightKgSnapshot: number | null,
    public readonly totalEffectiveVolumeKg: number,
    public readonly estimatedCaloriesKcal: number,
    public readonly notes: string | null,
    public readonly exercises: readonly WorkoutSessionExerciseEntity[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

import type { WorkoutSetEntity } from './workout-set.entity';

export class WorkoutSessionExerciseEntity {
  constructor(
    public readonly id: string,
    public readonly exerciseId: string,
    public readonly orderIndex: number,
    public readonly restSeconds: number,
    public readonly notes: string | null,
    public readonly sets: readonly WorkoutSetEntity[],
  ) {}
}

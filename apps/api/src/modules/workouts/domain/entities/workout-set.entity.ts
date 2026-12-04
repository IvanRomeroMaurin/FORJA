import type { SetType } from '@forja/domain';

export class WorkoutSetEntity {
  constructor(
    public readonly id: string,
    public readonly setNumber: number,
    public readonly setType: SetType,
    public readonly weightKg: number,
    public readonly reps: number,
    public readonly completed: boolean,
    public readonly completedAt: Date | null,
  ) {}
}

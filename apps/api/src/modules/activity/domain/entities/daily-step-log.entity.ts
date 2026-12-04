import type { StepSource } from '@forja/domain';

export class DailyStepLogEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly date: string,
    public readonly steps: number,
    public readonly source: StepSource,
    public readonly distanceKm: number,
    public readonly estimatedCaloriesKcal: number,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

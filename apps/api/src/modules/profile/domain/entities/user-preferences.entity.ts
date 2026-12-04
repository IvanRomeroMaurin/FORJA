import type { DistanceUnit, WeightUnit } from '@forja/domain';

export class UserPreferences {
  constructor(
    public readonly userId: string,
    public readonly weightUnit: WeightUnit,
    public readonly distanceUnit: DistanceUnit,
    public readonly dailyStepGoal: number,
    public readonly weeklyWorkoutDaysGoal: number,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

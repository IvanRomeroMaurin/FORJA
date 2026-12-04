import type { ActivityLevel, BiologicalSex, DistanceUnit, WeightUnit } from '@forja/domain';

export interface CreateUserProfileInput {
  userId: string;
  birthDate: string;
  biologicalSex: BiologicalSex;
  heightCm: number;
  activityLevel: ActivityLevel;
}

export interface UpdateUserProfileInput {
  birthDate?: string;
  biologicalSex?: BiologicalSex;
  heightCm?: number;
  activityLevel?: ActivityLevel;
}

export interface CreateBodyWeightLogInput {
  id: string;
  userId: string;
  weightKg: number;
  recordedAt: Date;
}

export interface CreateUserPreferencesInput {
  userId: string;
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  dailyStepGoal: number;
  weeklyWorkoutDaysGoal: number;
}

export interface UpdateUserPreferencesInput {
  weightUnit?: WeightUnit;
  distanceUnit?: DistanceUnit;
  dailyStepGoal?: number;
  weeklyWorkoutDaysGoal?: number;
}

import {
  DAILY_STEP_GOAL_DEFAULT,
  DEFAULT_DISTANCE_UNIT,
  DEFAULT_WEIGHT_UNIT,
  WEEKLY_WORKOUT_DAYS_GOAL_DEFAULT,
} from '@forja/domain';
import type { CreateUserPreferencesInput } from './profile.types';

export const DEFAULT_USER_PREFERENCES: Omit<CreateUserPreferencesInput, 'userId'> = {
  weightUnit: DEFAULT_WEIGHT_UNIT,
  distanceUnit: DEFAULT_DISTANCE_UNIT,
  dailyStepGoal: DAILY_STEP_GOAL_DEFAULT,
  weeklyWorkoutDaysGoal: WEEKLY_WORKOUT_DAYS_GOAL_DEFAULT,
};

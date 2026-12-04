import type { UserPreferencesRow } from '../../../../database/schema';
import { UserPreferences } from '../../domain/entities/user-preferences.entity';

export class UserPreferencesMapper {
  static toDomain(raw: UserPreferencesRow): UserPreferences {
    return new UserPreferences(
      raw.userId,
      raw.weightUnit,
      raw.distanceUnit,
      raw.dailyStepGoal,
      raw.weeklyWorkoutDaysGoal,
      raw.createdAt,
      raw.updatedAt,
    );
  }
}

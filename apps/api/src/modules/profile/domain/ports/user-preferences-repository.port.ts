import type {
  CreateUserPreferencesInput,
  UpdateUserPreferencesInput,
} from '../entities/profile.types';
import type { UserPreferences } from '../entities/user-preferences.entity';

export const USER_PREFERENCES_REPOSITORY = Symbol('USER_PREFERENCES_REPOSITORY');

export interface IUserPreferencesRepository {
  findByUserId(userId: string): Promise<UserPreferences | null>;
  create(input: CreateUserPreferencesInput): Promise<UserPreferences>;
  update(
    userId: string,
    input: UpdateUserPreferencesInput,
    updatedAt: Date,
  ): Promise<UserPreferences>;
}

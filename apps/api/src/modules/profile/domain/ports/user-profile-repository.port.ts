import type { CreateUserProfileInput, UpdateUserProfileInput } from '../entities/profile.types';
import type { UserProfile } from '../entities/user-profile.entity';

export const USER_PROFILE_REPOSITORY = Symbol('USER_PROFILE_REPOSITORY');

export interface IUserProfileRepository {
  findByUserId(userId: string): Promise<UserProfile | null>;
  create(input: CreateUserProfileInput): Promise<UserProfile>;
  update(userId: string, input: UpdateUserProfileInput, updatedAt: Date): Promise<UserProfile>;
}

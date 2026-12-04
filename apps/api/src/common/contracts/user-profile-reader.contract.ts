import type { ActivityLevel, BiologicalSex } from '@forja/domain';

export const USER_PROFILE_READER_CONTRACT = Symbol('USER_PROFILE_READER_CONTRACT');

export interface UserBiometricSnapshot {
  userId: string;
  birthDate: string;
  biologicalSex: BiologicalSex;
  heightCm: number;
  activityLevel: ActivityLevel;
  currentWeightKg: number | null;
}

export interface IUserProfileReaderContract {
  hasCompletedOnboarding(userId: string): Promise<boolean>;
  getBiometricSnapshot(userId: string): Promise<UserBiometricSnapshot | null>;
}

import { Inject, Injectable } from '@nestjs/common';
import type { ProfileOverviewResponse } from '@forja/domain';
import { UserPreferencesNotFoundError } from '../../domain/exceptions/profile.errors';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';
import {
  type IUserPreferencesRepository,
  USER_PREFERENCES_REPOSITORY,
} from '../../domain/ports/user-preferences-repository.port';
import {
  type IUserProfileRepository,
  USER_PROFILE_REPOSITORY,
} from '../../domain/ports/user-profile-repository.port';

@Injectable()
export class GetProfileUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly profileRepository: IUserProfileRepository,
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
    @Inject(USER_PREFERENCES_REPOSITORY)
    private readonly preferencesRepository: IUserPreferencesRepository,
  ) {}

  async execute(actorUserId: string): Promise<ProfileOverviewResponse> {
    const [profile, latestWeight, preferences] = await Promise.all([
      this.profileRepository.findByUserId(actorUserId),
      this.bodyWeightLogRepository.findLatestByUserId(actorUserId),
      this.preferencesRepository.findByUserId(actorUserId),
    ]);

    if (!preferences) {
      throw new UserPreferencesNotFoundError();
    }

    return {
      onboardingCompleted: profile !== null,
      profile: profile
        ? {
            userId: profile.userId,
            birthDate: profile.birthDate,
            biologicalSex: profile.biologicalSex,
            heightCm: profile.heightCm,
            activityLevel: profile.activityLevel,
            currentWeightKg: latestWeight ? latestWeight.weightKg : null,
            createdAt: profile.createdAt.toISOString(),
            updatedAt: profile.updatedAt.toISOString(),
          }
        : null,
      preferences: {
        userId: preferences.userId,
        weightUnit: preferences.weightUnit,
        distanceUnit: preferences.distanceUnit,
        dailyStepGoal: preferences.dailyStepGoal,
        weeklyWorkoutDaysGoal: preferences.weeklyWorkoutDaysGoal,
        createdAt: preferences.createdAt.toISOString(),
        updatedAt: preferences.updatedAt.toISOString(),
      },
    };
  }
}

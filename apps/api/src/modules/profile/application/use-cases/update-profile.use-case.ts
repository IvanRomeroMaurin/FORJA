import { Inject, Injectable } from '@nestjs/common';
import {
  MIN_USER_AGE_YEARS,
  type UpdateProfileRequest,
  type UserProfileResponse,
  calculateAgeYears,
} from '@forja/domain';
import { ProfileNotFoundError, UnderageUserError } from '../../domain/exceptions/profile.errors';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';
import {
  type IUserProfileRepository,
  USER_PROFILE_REPOSITORY,
} from '../../domain/ports/user-profile-repository.port';

@Injectable()
export class UpdateProfileUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly profileRepository: IUserProfileRepository,
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
  ) {}

  async execute(actorUserId: string, input: UpdateProfileRequest): Promise<UserProfileResponse> {
    const existing = await this.profileRepository.findByUserId(actorUserId);
    if (!existing) {
      throw new ProfileNotFoundError();
    }

    const now = new Date();
    if (input.birthDate !== undefined) {
      this.assertMinimumAge(input.birthDate, now);
    }

    const updated = await this.profileRepository.update(actorUserId, input, now);
    const latestWeight = await this.bodyWeightLogRepository.findLatestByUserId(actorUserId);

    return {
      userId: updated.userId,
      birthDate: updated.birthDate,
      biologicalSex: updated.biologicalSex,
      heightCm: updated.heightCm,
      activityLevel: updated.activityLevel,
      currentWeightKg: latestWeight ? latestWeight.weightKg : null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  private assertMinimumAge(birthDate: string, now: Date): void {
    let ageYears: number;
    try {
      ageYears = calculateAgeYears(birthDate, now);
    } catch {
      throw new UnderageUserError();
    }

    if (ageYears < MIN_USER_AGE_YEARS) {
      throw new UnderageUserError();
    }
  }
}

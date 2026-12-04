import { Inject, Injectable } from '@nestjs/common';
import {
  type CompleteOnboardingRequest,
  MIN_USER_AGE_YEARS,
  type UserProfileResponse,
  calculateAgeYears,
  generateUuidV7,
} from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  ProfileAlreadyExistsError,
  UnderageUserError,
} from '../../domain/exceptions/profile.errors';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';
import {
  type IUserProfileRepository,
  USER_PROFILE_REPOSITORY,
} from '../../domain/ports/user-profile-repository.port';

@Injectable()
export class CompleteOnboardingUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly profileRepository: IUserProfileRepository,
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    actorUserId: string,
    input: CompleteOnboardingRequest,
  ): Promise<UserProfileResponse> {
    const existing = await this.profileRepository.findByUserId(actorUserId);
    if (existing) {
      throw new ProfileAlreadyExistsError();
    }

    const now = new Date();
    this.assertMinimumAge(input.birthDate, now);

    const recordedAt = input.recordedAt ? new Date(input.recordedAt) : now;
    const weightLogId = input.weightLogId ?? generateUuidV7();

    const { profile, weightLog } = await this.unitOfWork.execute(async () => {
      const createdProfile = await this.profileRepository.create({
        userId: actorUserId,
        birthDate: input.birthDate,
        biologicalSex: input.biologicalSex,
        heightCm: input.heightCm,
        activityLevel: input.activityLevel,
      });

      const createdWeightLog = await this.bodyWeightLogRepository.create({
        id: weightLogId,
        userId: actorUserId,
        weightKg: input.weightKg,
        recordedAt,
      });

      return { profile: createdProfile, weightLog: createdWeightLog };
    });

    return {
      userId: profile.userId,
      birthDate: profile.birthDate,
      biologicalSex: profile.biologicalSex,
      heightCm: profile.heightCm,
      activityLevel: profile.activityLevel,
      currentWeightKg: weightLog.weightKg,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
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

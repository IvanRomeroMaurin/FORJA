import { Inject, Injectable } from '@nestjs/common';
import type {
  IUserProfileReaderContract,
  UserBiometricSnapshot,
} from '../../../../common/contracts/user-profile-reader.contract';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';
import {
  type IUserProfileRepository,
  USER_PROFILE_REPOSITORY,
} from '../../domain/ports/user-profile-repository.port';

@Injectable()
export class ReadUserProfileContractUseCase implements IUserProfileReaderContract {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly profileRepository: IUserProfileRepository,
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
  ) {}

  async hasCompletedOnboarding(userId: string): Promise<boolean> {
    const profile = await this.profileRepository.findByUserId(userId);
    return profile !== null;
  }

  async getBiometricSnapshot(userId: string): Promise<UserBiometricSnapshot | null> {
    const profile = await this.profileRepository.findByUserId(userId);
    if (!profile) {
      return null;
    }

    const latestWeight = await this.bodyWeightLogRepository.findLatestByUserId(userId);

    return {
      userId: profile.userId,
      birthDate: profile.birthDate,
      biologicalSex: profile.biologicalSex,
      heightCm: profile.heightCm,
      activityLevel: profile.activityLevel,
      currentWeightKg: latestWeight ? latestWeight.weightKg : null,
    };
  }
}

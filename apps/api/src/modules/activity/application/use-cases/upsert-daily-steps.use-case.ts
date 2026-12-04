import { Inject, Injectable } from '@nestjs/common';
import {
  type DailyStepLogDto,
  type UpsertDailyStepsInput,
  estimateCaloriesKcalFromSteps,
  estimateDistanceKmFromSteps,
} from '@forja/domain';
import {
  USER_PROFILE_READER_CONTRACT,
  type IUserProfileReaderContract,
} from '../../../../common/contracts/user-profile-reader.contract';
import { ActivityProfileIncompleteError } from '../../domain/exceptions/activity.errors';
import {
  STEP_LOG_REPOSITORY,
  type IStepLogRepository,
} from '../../domain/ports/step-log-repository.port';
import { toDailyStepLogDto } from '../dto/activity.presenter';

@Injectable()
export class UpsertDailyStepsUseCase {
  constructor(
    @Inject(STEP_LOG_REPOSITORY) private readonly stepRepo: IStepLogRepository,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
  ) {}

  async execute(
    userId: string,
    date: string,
    input: UpsertDailyStepsInput,
  ): Promise<DailyStepLogDto> {
    const biometrics = await this.profileReader.getBiometricSnapshot(userId);
    if (!biometrics) {
      throw new ActivityProfileIncompleteError();
    }

    const distanceKm = estimateDistanceKmFromSteps({
      steps: input.steps,
      heightCm: biometrics.heightCm,
      biologicalSex: biometrics.biologicalSex,
    });
    const estimatedCaloriesKcal =
      biometrics.currentWeightKg && biometrics.currentWeightKg > 0
        ? estimateCaloriesKcalFromSteps({
            steps: input.steps,
            heightCm: biometrics.heightCm,
            biologicalSex: biometrics.biologicalSex,
            weightKg: biometrics.currentWeightKg,
          })
        : 0;

    const saved = await this.stepRepo.upsert({
      userId,
      date,
      steps: input.steps,
      source: input.source,
      distanceKm,
      estimatedCaloriesKcal,
    });
    return toDailyStepLogDto(saved);
  }
}

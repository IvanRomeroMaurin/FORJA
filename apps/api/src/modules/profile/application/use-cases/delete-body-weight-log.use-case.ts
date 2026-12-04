import { Inject, Injectable } from '@nestjs/common';
import {
  BodyWeightLogForbiddenError,
  BodyWeightLogNotFoundError,
  CannotDeleteLastBodyWeightLogError,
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
export class DeleteBodyWeightLogUseCase {
  constructor(
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly profileRepository: IUserProfileRepository,
  ) {}

  async execute(actorUserId: string, logId: string): Promise<void> {
    const existing = await this.bodyWeightLogRepository.findById(logId);
    if (!existing) {
      throw new BodyWeightLogNotFoundError(logId);
    }

    if (!existing.belongsToUser(actorUserId)) {
      throw new BodyWeightLogForbiddenError();
    }

    const [profile, totalLogs] = await Promise.all([
      this.profileRepository.findByUserId(actorUserId),
      this.bodyWeightLogRepository.countByUserId(actorUserId),
    ]);

    if (profile && totalLogs <= 1) {
      throw new CannotDeleteLastBodyWeightLogError();
    }

    await this.bodyWeightLogRepository.deleteById(logId);
  }
}

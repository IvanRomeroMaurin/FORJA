import { Inject, Injectable } from '@nestjs/common';
import type { BodyWeightLogsListResponse } from '@forja/domain';
import {
  BODY_WEIGHT_LOG_REPOSITORY,
  type IBodyWeightLogRepository,
} from '../../domain/ports/body-weight-log-repository.port';

@Injectable()
export class ListBodyWeightLogsUseCase {
  constructor(
    @Inject(BODY_WEIGHT_LOG_REPOSITORY)
    private readonly bodyWeightLogRepository: IBodyWeightLogRepository,
  ) {}

  async execute(actorUserId: string): Promise<BodyWeightLogsListResponse> {
    const logs = await this.bodyWeightLogRepository.findAllByUserId(actorUserId);

    return {
      items: logs.map((log) => ({
        id: log.id,
        userId: log.userId,
        weightKg: log.weightKg,
        recordedAt: log.recordedAt.toISOString(),
        createdAt: log.createdAt.toISOString(),
      })),
    };
  }
}

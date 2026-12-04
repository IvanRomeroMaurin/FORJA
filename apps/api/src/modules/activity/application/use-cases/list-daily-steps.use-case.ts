import { Inject, Injectable } from '@nestjs/common';
import type { DailyStepLogDto, ListStepsQuery } from '@forja/domain';
import {
  STEP_LOG_REPOSITORY,
  type IStepLogRepository,
} from '../../domain/ports/step-log-repository.port';
import { toDailyStepLogDto } from '../dto/activity.presenter';

@Injectable()
export class ListDailyStepsUseCase {
  constructor(@Inject(STEP_LOG_REPOSITORY) private readonly stepRepo: IStepLogRepository) {}

  async execute(userId: string, query: ListStepsQuery): Promise<DailyStepLogDto[]> {
    const logs = await this.stepRepo.listByRange(userId, query.from, query.to);
    return logs.map(toDailyStepLogDto);
  }
}

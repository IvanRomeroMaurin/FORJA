import type { StepSource } from '@forja/domain';
import type { DailyStepLogEntity } from '../entities/daily-step-log.entity';

export const STEP_LOG_REPOSITORY = Symbol('STEP_LOG_REPOSITORY');

export interface UpsertDailyStepLogRecord {
  userId: string;
  date: string;
  steps: number;
  source: StepSource;
  distanceKm: number;
  estimatedCaloriesKcal: number;
}

export interface IStepLogRepository {
  upsert(record: UpsertDailyStepLogRecord): Promise<DailyStepLogEntity>;
  listByRange(userId: string, from: string, to: string): Promise<DailyStepLogEntity[]>;
}

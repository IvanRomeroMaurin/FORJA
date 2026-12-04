import type { BodyWeightLog } from '../entities/body-weight-log.entity';
import type { CreateBodyWeightLogInput } from '../entities/profile.types';

export const BODY_WEIGHT_LOG_REPOSITORY = Symbol('BODY_WEIGHT_LOG_REPOSITORY');

export interface IBodyWeightLogRepository {
  findById(id: string): Promise<BodyWeightLog | null>;
  findLatestByUserId(userId: string): Promise<BodyWeightLog | null>;
  findAllByUserId(userId: string): Promise<BodyWeightLog[]>;
  countByUserId(userId: string): Promise<number>;
  create(input: CreateBodyWeightLogInput): Promise<BodyWeightLog>;
  deleteById(id: string): Promise<void>;
}

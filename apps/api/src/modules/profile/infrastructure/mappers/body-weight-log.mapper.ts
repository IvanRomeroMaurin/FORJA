import type { BodyWeightLogRow } from '../../../../database/schema';
import { BodyWeightLog } from '../../domain/entities/body-weight-log.entity';

export class BodyWeightLogMapper {
  static toDomain(raw: BodyWeightLogRow): BodyWeightLog {
    return new BodyWeightLog(
      raw.id,
      raw.userId,
      Number(raw.weightKg),
      raw.recordedAt,
      raw.createdAt,
    );
  }
}

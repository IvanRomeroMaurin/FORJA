import type { CardioDiscipline, CardioIntervalKind, CardioMode, StepSource } from '@forja/domain';
import type {
  CardioIntervalRow,
  CardioSessionRow,
  DailyStepLogRow,
} from '../../../../database/schema/activity.schema';
import { CardioIntervalEntity } from '../../domain/entities/cardio-interval.entity';
import { CardioSessionEntity } from '../../domain/entities/cardio-session.entity';
import { DailyStepLogEntity } from '../../domain/entities/daily-step-log.entity';

export function mapCardioIntervalRow(row: CardioIntervalRow): CardioIntervalEntity {
  return new CardioIntervalEntity(
    row.id,
    row.orderIndex,
    row.kind as CardioIntervalKind,
    row.durationSeconds,
    row.distanceMeters,
  );
}

export function mapCardioSessionRow(
  row: CardioSessionRow,
  intervals: readonly CardioIntervalEntity[],
): CardioSessionEntity {
  return new CardioSessionEntity(
    row.id,
    row.userId,
    row.discipline as CardioDiscipline,
    row.mode as CardioMode,
    row.startedAt,
    row.durationSeconds,
    row.distanceKm !== null ? Number(row.distanceKm) : null,
    row.rpe,
    row.bodyWeightKgSnapshot !== null ? Number(row.bodyWeightKgSnapshot) : null,
    row.estimatedCaloriesKcal,
    row.notes,
    intervals,
    row.createdAt,
    row.updatedAt,
    row.routePoints ?? [],
  );
}

export function mapDailyStepLogRow(row: DailyStepLogRow): DailyStepLogEntity {
  return new DailyStepLogEntity(
    row.id,
    row.userId,
    row.date,
    row.steps,
    row.source as StepSource,
    Number(row.distanceKm),
    row.estimatedCaloriesKcal,
    row.createdAt,
    row.updatedAt,
  );
}

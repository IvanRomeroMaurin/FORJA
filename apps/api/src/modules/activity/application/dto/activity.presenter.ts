import { type CardioSessionDto, type DailyStepLogDto, computeCardioMetrics } from '@forja/domain';
import type { CardioSessionEntity } from '../../domain/entities/cardio-session.entity';
import type { DailyStepLogEntity } from '../../domain/entities/daily-step-log.entity';

export function toCardioSessionDto(entity: CardioSessionEntity): CardioSessionDto {
  // Ritmo y velocidad se derivan al leer: persistirlos duplicaría una fórmula que ya vive en el dominio.
  const { paceMinPerKm, speedKmh } = computeCardioMetrics({
    discipline: entity.discipline,
    durationSeconds: entity.durationSeconds,
    distanceKm: entity.distanceKm,
  });

  return {
    id: entity.id,
    userId: entity.userId,
    discipline: entity.discipline,
    mode: entity.mode,
    startedAt: entity.startedAt.toISOString(),
    durationSeconds: entity.durationSeconds,
    distanceKm: entity.distanceKm,
    paceMinPerKm,
    speedKmh,
    rpe: entity.rpe,
    bodyWeightKgSnapshot: entity.bodyWeightKgSnapshot,
    estimatedCaloriesKcal: entity.estimatedCaloriesKcal,
    notes: entity.notes,
    intervals: entity.intervals.map((interval) => ({
      id: interval.id,
      orderIndex: interval.orderIndex,
      kind: interval.kind,
      durationSeconds: interval.durationSeconds,
      distanceMeters: interval.distanceMeters,
    })),
    routePoints: [...entity.routePoints],
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

export function toDailyStepLogDto(entity: DailyStepLogEntity): DailyStepLogDto {
  return {
    id: entity.id,
    userId: entity.userId,
    date: entity.date,
    steps: entity.steps,
    source: entity.source,
    distanceKm: entity.distanceKm,
    estimatedCaloriesKcal: entity.estimatedCaloriesKcal,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

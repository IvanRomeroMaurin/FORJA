import type { CardioIntervalInput } from '@forja/domain';
import type { SaveCardioSessionRecord } from '../../domain/ports/cardio-repository.port';

export function toIntervalRecords(
  intervals: readonly CardioIntervalInput[],
): SaveCardioSessionRecord['intervals'] {
  return intervals.map((interval) => ({
    id: interval.id,
    orderIndex: interval.orderIndex,
    kind: interval.kind,
    durationSeconds: interval.durationSeconds,
    distanceMeters: interval.distanceMeters ?? null,
  }));
}

import type { CardioDiscipline, CardioMode, CardioRoutePoint } from '@forja/domain';
import type { CardioIntervalEntity } from './cardio-interval.entity';

export class CardioSessionEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly discipline: CardioDiscipline,
    public readonly mode: CardioMode,
    public readonly startedAt: Date,
    public readonly durationSeconds: number,
    public readonly distanceKm: number | null,
    public readonly rpe: number | null,
    public readonly bodyWeightKgSnapshot: number | null,
    public readonly estimatedCaloriesKcal: number,
    public readonly notes: string | null,
    public readonly intervals: readonly CardioIntervalEntity[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly routePoints: readonly CardioRoutePoint[] = [],
  ) {}

  isOwnedBy(actorUserId: string): boolean {
    return this.userId === actorUserId;
  }
}

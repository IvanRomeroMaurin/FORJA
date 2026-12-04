import type { CardioIntervalKind } from '@forja/domain';

export class CardioIntervalEntity {
  constructor(
    public readonly id: string,
    public readonly orderIndex: number,
    public readonly kind: CardioIntervalKind,
    public readonly durationSeconds: number,
    public readonly distanceMeters: number | null,
  ) {}
}

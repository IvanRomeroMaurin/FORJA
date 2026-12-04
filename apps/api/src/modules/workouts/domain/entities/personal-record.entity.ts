import type { PersonalRecordType } from '@forja/domain';

export class PersonalRecordEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly exerciseId: string,
    public readonly recordType: PersonalRecordType,
    public readonly value: number,
    public readonly workoutSetId: string,
    public readonly workoutSessionId: string,
    public readonly achievedAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

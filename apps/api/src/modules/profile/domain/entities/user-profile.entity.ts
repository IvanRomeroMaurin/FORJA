import {
  type ActivityLevel,
  type BiologicalSex,
  MIN_USER_AGE_YEARS,
  calculateAgeYears,
} from '@forja/domain';

export class UserProfile {
  constructor(
    public readonly userId: string,
    public readonly birthDate: string,
    public readonly biologicalSex: BiologicalSex,
    public readonly heightCm: number,
    public readonly activityLevel: ActivityLevel,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  getAgeYears(referenceDate: Date): number {
    return calculateAgeYears(this.birthDate, referenceDate);
  }

  meetsMinimumAge(referenceDate: Date): boolean {
    return this.getAgeYears(referenceDate) >= MIN_USER_AGE_YEARS;
  }
}

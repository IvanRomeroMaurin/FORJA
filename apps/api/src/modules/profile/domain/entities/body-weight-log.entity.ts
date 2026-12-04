export class BodyWeightLog {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly weightKg: number,
    public readonly recordedAt: Date,
    public readonly createdAt: Date,
  ) {}

  belongsToUser(actorUserId: string): boolean {
    return this.userId === actorUserId;
  }
}

export class RefreshToken {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly familyId: string,
    public readonly tokenHash: string,
    public readonly replacedByTokenId: string | null,
    public readonly expiresAt: Date,
    public readonly revokedAt: Date | null,
    public readonly createdAt: Date,
  ) {}

  isRevoked(): boolean {
    return this.revokedAt !== null;
  }

  isExpired(now: Date): boolean {
    return this.expiresAt.getTime() <= now.getTime();
  }

  isUsable(now: Date): boolean {
    return !this.isRevoked() && !this.isExpired(now);
  }

  belongsToUser(userId: string): boolean {
    return this.userId === userId;
  }
}

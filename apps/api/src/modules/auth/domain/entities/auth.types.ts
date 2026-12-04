export interface CreateUserInput {
  id: string;
  email: string;
  passwordHash: string;
}

export interface CreateRefreshTokenInput {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface AccessTokenPayload {
  userId: string;
  email: string;
}

export interface SignedAccessToken {
  accessToken: string;
  expiresInSec: number;
}

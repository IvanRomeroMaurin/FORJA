import type { AccessTokenPayload, SignedAccessToken } from '../entities/auth.types';

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface ITokenService {
  signAccessToken(payload: AccessTokenPayload): SignedAccessToken;
  generateOpaqueRefreshToken(): string;
  hashRefreshToken(rawToken: string): string;
  getRefreshTokenTtlMs(): number;
}

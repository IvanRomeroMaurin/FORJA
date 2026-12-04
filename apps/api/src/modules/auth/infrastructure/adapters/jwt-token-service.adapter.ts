import { createHmac, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { loadApiEnv, parseDurationToSeconds } from '../../../../config/env.schema';
import type { AccessTokenPayload, SignedAccessToken } from '../../domain/entities/auth.types';
import type { ITokenService } from '../../domain/ports/token-service.port';

@Injectable()
export class JwtTokenServiceAdapter implements ITokenService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessTtlSec: number;
  private readonly refreshTtlMs: number;

  constructor() {
    const env = loadApiEnv();
    this.accessSecret = env.JWT_ACCESS_SECRET;
    this.refreshSecret = env.JWT_REFRESH_SECRET;
    this.accessTtlSec = parseDurationToSeconds(env.JWT_ACCESS_TTL);
    this.refreshTtlMs = parseDurationToSeconds(env.JWT_REFRESH_TTL) * 1000;
  }

  signAccessToken(payload: AccessTokenPayload): SignedAccessToken {
    const accessToken = jwt.sign(
      {
        email: payload.email,
        typ: 'access',
      },
      this.accessSecret,
      {
        algorithm: 'HS256',
        subject: payload.userId,
        expiresIn: this.accessTtlSec,
      },
    );

    return {
      accessToken,
      expiresInSec: this.accessTtlSec,
    };
  }

  generateOpaqueRefreshToken(): string {
    // 256 bits de entropía criptográfica pura (nunca UUIDv7) para el secreto de sesión.
    return randomBytes(32).toString('base64url');
  }

  hashRefreshToken(rawToken: string): string {
    // HMAC-SHA256 con JWT_REFRESH_SECRET produce exactamente 64 chars hex y añade pepper del servidor.
    return createHmac('sha256', this.refreshSecret).update(rawToken).digest('hex');
  }

  getRefreshTokenTtlMs(): number {
    return this.refreshTtlMs;
  }
}

import { Injectable } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { refreshTokens } from '../../../../database/schema';
import type { CreateRefreshTokenInput } from '../../domain/entities/auth.types';
import type { RefreshToken } from '../../domain/entities/refresh-token.entity';
import type { IRefreshTokenRepository } from '../../domain/ports/refresh-token-repository.port';
import { RefreshTokenMapper } from '../mappers/refresh-token.mapper';

@Injectable()
export class DrizzleRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly database: DatabaseService) {}

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const [row] = await this.database.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    return row ? RefreshTokenMapper.toDomain(row) : null;
  }

  async create(input: CreateRefreshTokenInput): Promise<RefreshToken> {
    const [row] = await this.database.db
      .insert(refreshTokens)
      .values({
        id: input.id,
        userId: input.userId,
        familyId: input.familyId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir el refresh token en PostgreSQL.');
    }

    return RefreshTokenMapper.toDomain(row);
  }

  async markRotated(tokenId: string, replacedByTokenId: string, revokedAt: Date): Promise<void> {
    await this.database.db
      .update(refreshTokens)
      .set({
        revokedAt,
        replacedByTokenId,
      })
      .where(and(eq(refreshTokens.id, tokenId), isNull(refreshTokens.revokedAt)));
  }

  async revokeFamily(familyId: string, revokedAt: Date): Promise<void> {
    await this.database.db
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }
}

import type { RefreshTokenRow } from '../../../../database/schema';
import { RefreshToken } from '../../domain/entities/refresh-token.entity';

export class RefreshTokenMapper {
  static toDomain(raw: RefreshTokenRow): RefreshToken {
    return new RefreshToken(
      raw.id,
      raw.userId,
      raw.familyId,
      raw.tokenHash,
      raw.replacedByTokenId,
      raw.expiresAt,
      raw.revokedAt,
      raw.createdAt,
    );
  }
}

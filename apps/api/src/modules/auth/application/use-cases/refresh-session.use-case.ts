import { Inject, Injectable } from '@nestjs/common';
import { type RefreshResponse, type RefreshTokenRequest, generateUuidV7 } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  InvalidRefreshTokenError,
  RefreshTokenReuseDetectedError,
} from '../../domain/exceptions/auth.errors';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/ports/refresh-token-repository.port';
import { type ITokenService, TOKEN_SERVICE } from '../../domain/ports/token-service.port';
import { type IUserRepository, USER_REPOSITORY } from '../../domain/ports/user-repository.port';

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: ITokenService,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(input: RefreshTokenRequest): Promise<RefreshResponse> {
    const tokenHash = this.tokenService.hashRefreshToken(input.refreshToken);
    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new InvalidRefreshTokenError();
    }

    const now = new Date();

    // Detección de reuso: se persiste la revocación de toda la familia fuera de
    // la transacción de rotación para que el rollback no revierta la protección.
    if (storedToken.isRevoked()) {
      await this.refreshTokenRepository.revokeFamily(storedToken.familyId, now);
      throw new RefreshTokenReuseDetectedError();
    }

    if (storedToken.isExpired(now)) {
      throw new InvalidRefreshTokenError();
    }

    const user = await this.userRepository.findById(storedToken.userId);
    if (!user || !storedToken.belongsToUser(user.id)) {
      throw new InvalidRefreshTokenError();
    }

    const nextTokenId = generateUuidV7();
    const rawNextRefreshToken = this.tokenService.generateOpaqueRefreshToken();
    const nextTokenHash = this.tokenService.hashRefreshToken(rawNextRefreshToken);
    const nextExpiresAt = new Date(now.getTime() + this.tokenService.getRefreshTokenTtlMs());

    await this.unitOfWork.execute(async () => {
      await this.refreshTokenRepository.create({
        id: nextTokenId,
        userId: user.id,
        familyId: storedToken.familyId,
        tokenHash: nextTokenHash,
        expiresAt: nextExpiresAt,
      });

      await this.refreshTokenRepository.markRotated(storedToken.id, nextTokenId, now);
    });

    const signedAccess = this.tokenService.signAccessToken({
      userId: user.id,
      email: user.email,
    });

    return {
      tokens: {
        accessToken: signedAccess.accessToken,
        refreshToken: rawNextRefreshToken,
        accessTokenExpiresInSec: signedAccess.expiresInSec,
      },
    };
  }
}

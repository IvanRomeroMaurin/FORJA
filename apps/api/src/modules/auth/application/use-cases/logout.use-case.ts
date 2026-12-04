import { Inject, Injectable } from '@nestjs/common';
import type { LogoutRequest } from '@forja/domain';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/ports/refresh-token-repository.port';
import { type ITokenService, TOKEN_SERVICE } from '../../domain/ports/token-service.port';

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: ITokenService,
  ) {}

  async execute(input: LogoutRequest): Promise<void> {
    const tokenHash = this.tokenService.hashRefreshToken(input.refreshToken);
    const storedToken = await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      return;
    }

    await this.refreshTokenRepository.revokeFamily(storedToken.familyId, new Date());
  }
}

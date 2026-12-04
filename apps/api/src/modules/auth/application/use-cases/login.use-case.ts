import { Inject, Injectable } from '@nestjs/common';
import { type AuthResponse, type LoginRequest, generateUuidV7 } from '@forja/domain';
import {
  type IUserProfileReaderContract,
  USER_PROFILE_READER_CONTRACT,
} from '../../../../common/contracts/user-profile-reader.contract';
import { InvalidCredentialsError } from '../../domain/exceptions/auth.errors';
import { type IPasswordHasher, PASSWORD_HASHER } from '../../domain/ports/password-hasher.port';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/ports/refresh-token-repository.port';
import { type ITokenService, TOKEN_SERVICE } from '../../domain/ports/token-service.port';
import { type IUserRepository, USER_REPOSITORY } from '../../domain/ports/user-repository.port';

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: ITokenService,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
  ) {}

  async execute(input: LoginRequest): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new InvalidCredentialsError();
    }

    const passwordMatches = await this.passwordHasher.verify(user.passwordHash, input.password);
    if (!passwordMatches) {
      throw new InvalidCredentialsError();
    }

    const rawRefreshToken = this.tokenService.generateOpaqueRefreshToken();
    const refreshTokenHash = this.tokenService.hashRefreshToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + this.tokenService.getRefreshTokenTtlMs());

    await this.refreshTokenRepository.create({
      id: generateUuidV7(),
      userId: user.id,
      familyId: generateUuidV7(),
      tokenHash: refreshTokenHash,
      expiresAt,
    });

    const onboardingCompleted = await this.profileReader.hasCompletedOnboarding(user.id);
    const signedAccess = this.tokenService.signAccessToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        onboardingCompleted,
        createdAt: user.createdAt.toISOString(),
      },
      tokens: {
        accessToken: signedAccess.accessToken,
        refreshToken: rawRefreshToken,
        accessTokenExpiresInSec: signedAccess.expiresInSec,
      },
    };
  }
}

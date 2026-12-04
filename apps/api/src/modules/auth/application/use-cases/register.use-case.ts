import { Inject, Injectable } from '@nestjs/common';
import { type AuthResponse, type RegisterRequest, generateUuidV7 } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  type IUserPreferencesInitializerContract,
  USER_PREFERENCES_INITIALIZER_CONTRACT,
} from '../../../../common/contracts/user-preferences-initializer.contract';
import { EmailAlreadyInUseError } from '../../domain/exceptions/auth.errors';
import { type IPasswordHasher, PASSWORD_HASHER } from '../../domain/ports/password-hasher.port';
import {
  type IRefreshTokenRepository,
  REFRESH_TOKEN_REPOSITORY,
} from '../../domain/ports/refresh-token-repository.port';
import { type ITokenService, TOKEN_SERVICE } from '../../domain/ports/token-service.port';
import { type IUserRepository, USER_REPOSITORY } from '../../domain/ports/user-repository.port';

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: ITokenService,
    @Inject(USER_PREFERENCES_INITIALIZER_CONTRACT)
    private readonly preferencesInitializer: IUserPreferencesInitializerContract,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(input: RegisterRequest): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new EmailAlreadyInUseError();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const userId = generateUuidV7();
    const familyId = generateUuidV7();
    const refreshTokenId = generateUuidV7();
    const rawRefreshToken = this.tokenService.generateOpaqueRefreshToken();
    const refreshTokenHash = this.tokenService.hashRefreshToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + this.tokenService.getRefreshTokenTtlMs());

    const createdUser = await this.unitOfWork.execute(async () => {
      const user = await this.userRepository.create({
        id: userId,
        email: normalizedEmail,
        passwordHash,
      });

      await this.preferencesInitializer.initializeForUser(user.id);

      await this.refreshTokenRepository.create({
        id: refreshTokenId,
        userId: user.id,
        familyId,
        tokenHash: refreshTokenHash,
        expiresAt,
      });

      return user;
    });

    const signedAccess = this.tokenService.signAccessToken({
      userId: createdUser.id,
      email: createdUser.email,
    });

    return {
      user: {
        id: createdUser.id,
        email: createdUser.email,
        onboardingCompleted: false,
        createdAt: createdUser.createdAt.toISOString(),
      },
      tokens: {
        accessToken: signedAccess.accessToken,
        refreshToken: rawRefreshToken,
        accessTokenExpiresInSec: signedAccess.expiresInSec,
      },
    };
  }
}

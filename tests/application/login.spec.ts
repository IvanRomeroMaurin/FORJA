import { describe, expect, it, vi } from 'vitest';
import { AuthResponseSchema } from '@forja/domain';
import type { IUserProfileReaderContract } from '@/common/contracts/user-profile-reader.contract';
import { LoginUseCase } from '@/modules/auth/application/use-cases/login.use-case';
import { User } from '@/modules/auth/domain/entities/user.entity';
import { InvalidCredentialsError } from '@/modules/auth/domain/exceptions/auth.errors';
import type { IPasswordHasher } from '@/modules/auth/domain/ports/password-hasher.port';
import type { IRefreshTokenRepository } from '@/modules/auth/domain/ports/refresh-token-repository.port';
import type { ITokenService } from '@/modules/auth/domain/ports/token-service.port';
import type { IUserRepository } from '@/modules/auth/domain/ports/user-repository.port';

describe('LoginUseCase', () => {
  const existingUser = new User(
    '019ae8f9-5d80-7bcd-bf11-223344556677',
    'ivan@forja.app',
    '$argon2id$hashed',
    new Date('2026-12-04T15:00:00.000Z'),
    new Date('2026-12-04T15:00:00.000Z'),
  );

  const createDeps = () => {
    const userRepository: IUserRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn().mockResolvedValue(existingUser),
      create: vi.fn(),
    };
    const refreshTokenRepository: IRefreshTokenRepository = {
      findByTokenHash: vi.fn(),
      create: vi.fn().mockResolvedValue(undefined),
      markRotated: vi.fn(),
      revokeFamily: vi.fn(),
    };
    const passwordHasher: IPasswordHasher = {
      hash: vi.fn(),
      verify: vi.fn().mockResolvedValue(true),
    };
    const tokenService: ITokenService = {
      signAccessToken: vi.fn().mockReturnValue({ accessToken: 'jwt-access', expiresInSec: 900 }),
      generateOpaqueRefreshToken: vi.fn().mockReturnValue('raw-refresh'),
      hashRefreshToken: vi.fn().mockReturnValue('b'.repeat(64)),
      getRefreshTokenTtlMs: vi.fn().mockReturnValue(30 * 24 * 60 * 60 * 1000),
    };
    const profileReader: IUserProfileReaderContract = {
      hasCompletedOnboarding: vi.fn().mockResolvedValue(true),
      getBiometricSnapshot: vi.fn(),
    };

    return { userRepository, refreshTokenRepository, passwordHasher, tokenService, profileReader };
  };

  it('autentica usuario válido e informa estado de onboarding', async () => {
    const deps = createDeps();
    const useCase = new LoginUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.profileReader,
    );

    const result = await useCase.execute({ email: 'ivan@forja.app', password: 'Password123!' });

    expect(AuthResponseSchema.safeParse(result).success).toBe(true);
    expect(result.user.onboardingCompleted).toBe(true);
    expect(deps.refreshTokenRepository.create).toHaveBeenCalledTimes(1);
  });

  it('lanza InvalidCredentialsError si el usuario no existe', async () => {
    const deps = createDeps();
    vi.mocked(deps.userRepository.findByEmail).mockResolvedValue(null);

    const useCase = new LoginUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.profileReader,
    );

    await expect(
      useCase.execute({ email: 'missing@forja.app', password: 'Password123!' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('lanza InvalidCredentialsError si la contraseña no coincide', async () => {
    const deps = createDeps();
    vi.mocked(deps.passwordHasher.verify).mockResolvedValue(false);

    const useCase = new LoginUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.profileReader,
    );

    await expect(
      useCase.execute({ email: 'ivan@forja.app', password: 'WrongPassword1!' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });
});

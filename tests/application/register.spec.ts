import { describe, expect, it, vi } from 'vitest';
import { AuthResponseSchema } from '@forja/domain';
import type { IUnitOfWork } from '@/common/contracts/unit-of-work.contract';
import type { IUserPreferencesInitializerContract } from '@/common/contracts/user-preferences-initializer.contract';
import { RegisterUseCase } from '@/modules/auth/application/use-cases/register.use-case';
import { User } from '@/modules/auth/domain/entities/user.entity';
import { EmailAlreadyInUseError } from '@/modules/auth/domain/exceptions/auth.errors';
import type { IPasswordHasher } from '@/modules/auth/domain/ports/password-hasher.port';
import type { IRefreshTokenRepository } from '@/modules/auth/domain/ports/refresh-token-repository.port';
import type { ITokenService } from '@/modules/auth/domain/ports/token-service.port';
import type { IUserRepository } from '@/modules/auth/domain/ports/user-repository.port';

describe('RegisterUseCase', () => {
  const createDeps = () => {
    const userRepository: IUserRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (input) => {
        const now = new Date('2026-12-04T15:00:00.000Z');
        return new User(input.id, input.email, input.passwordHash, now, now);
      }),
    };
    const refreshTokenRepository: IRefreshTokenRepository = {
      findByTokenHash: vi.fn(),
      create: vi.fn().mockResolvedValue(undefined),
      markRotated: vi.fn(),
      revokeFamily: vi.fn(),
    };
    const passwordHasher: IPasswordHasher = {
      hash: vi.fn().mockResolvedValue('$argon2id$hashed'),
      verify: vi.fn(),
    };
    const tokenService: ITokenService = {
      signAccessToken: vi.fn().mockReturnValue({ accessToken: 'jwt-access', expiresInSec: 900 }),
      generateOpaqueRefreshToken: vi.fn().mockReturnValue('raw-refresh-token'),
      hashRefreshToken: vi.fn().mockReturnValue('a'.repeat(64)),
      getRefreshTokenTtlMs: vi.fn().mockReturnValue(30 * 24 * 60 * 60 * 1000),
    };
    const preferencesInitializer: IUserPreferencesInitializerContract = {
      initializeForUser: vi.fn().mockResolvedValue(undefined),
    };
    const unitOfWork: IUnitOfWork = {
      execute: vi.fn().mockImplementation(async (work) => work()),
    };

    return {
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenService,
      preferencesInitializer,
      unitOfWork,
    };
  };

  it('crea usuario, inicializa preferencias y emite sesión dentro de IUnitOfWork', async () => {
    const deps = createDeps();
    const useCase = new RegisterUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.preferencesInitializer,
      deps.unitOfWork,
    );

    const result = await useCase.execute({
      email: 'Ivan@Forja.App',
      password: 'Password123!',
    });

    expect(AuthResponseSchema.safeParse(result).success).toBe(true);
    expect(result.user.email).toBe('ivan@forja.app');
    expect(result.user.onboardingCompleted).toBe(false);
    expect(deps.unitOfWork.execute).toHaveBeenCalledTimes(1);
    expect(deps.preferencesInitializer.initializeForUser).toHaveBeenCalledWith(result.user.id);
    expect(deps.refreshTokenRepository.create).toHaveBeenCalledTimes(1);
  });

  it('lanza EmailAlreadyInUseError si el correo ya existe', async () => {
    const deps = createDeps();
    const now = new Date();
    vi.mocked(deps.userRepository.findByEmail).mockResolvedValue(
      new User('019ae8f9-5d80-7bcd-bf11-223344556677', 'ivan@forja.app', 'hash', now, now),
    );

    const useCase = new RegisterUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.passwordHasher,
      deps.tokenService,
      deps.preferencesInitializer,
      deps.unitOfWork,
    );

    await expect(
      useCase.execute({ email: 'ivan@forja.app', password: 'Password123!' }),
    ).rejects.toThrow(EmailAlreadyInUseError);
    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { RefreshResponseSchema } from '@forja/domain';
import type { IUnitOfWork } from '@/common/contracts/unit-of-work.contract';
import { LogoutUseCase } from '@/modules/auth/application/use-cases/logout.use-case';
import { RefreshSessionUseCase } from '@/modules/auth/application/use-cases/refresh-session.use-case';
import { RefreshToken } from '@/modules/auth/domain/entities/refresh-token.entity';
import { User } from '@/modules/auth/domain/entities/user.entity';
import {
  InvalidRefreshTokenError,
  RefreshTokenReuseDetectedError,
} from '@/modules/auth/domain/exceptions/auth.errors';
import type { IRefreshTokenRepository } from '@/modules/auth/domain/ports/refresh-token-repository.port';
import type { ITokenService } from '@/modules/auth/domain/ports/token-service.port';
import type { IUserRepository } from '@/modules/auth/domain/ports/user-repository.port';

describe('RefreshSessionUseCase & LogoutUseCase', () => {
  const userId = '019ae8f9-5d80-7bcd-bf11-223344556677';
  const familyId = '019ae8f9-5d82-7000-8000-000000000000';
  const user = new User(userId, 'ivan@forja.app', 'hash', new Date(), new Date());

  const createDeps = () => {
    const userRepository: IUserRepository = {
      findById: vi.fn().mockResolvedValue(user),
      findByEmail: vi.fn(),
      create: vi.fn(),
    };
    const refreshTokenRepository: IRefreshTokenRepository = {
      findByTokenHash: vi.fn(),
      create: vi.fn().mockResolvedValue(undefined),
      markRotated: vi.fn().mockResolvedValue(undefined),
      revokeFamily: vi.fn().mockResolvedValue(undefined),
    };
    const tokenService: ITokenService = {
      signAccessToken: vi.fn().mockReturnValue({ accessToken: 'new-jwt', expiresInSec: 900 }),
      generateOpaqueRefreshToken: vi.fn().mockReturnValue('new-raw-refresh'),
      hashRefreshToken: vi.fn().mockReturnValue('c'.repeat(64)),
      getRefreshTokenTtlMs: vi.fn().mockReturnValue(30 * 24 * 60 * 60 * 1000),
    };
    const unitOfWork: IUnitOfWork = {
      execute: vi.fn().mockImplementation(async (work) => work()),
    };

    return { userRepository, refreshTokenRepository, tokenService, unitOfWork };
  };

  it('rota el refresh token preservando familyId dentro de IUnitOfWork', async () => {
    const deps = createDeps();
    const activeToken = new RefreshToken(
      'tok-1',
      userId,
      familyId,
      'c'.repeat(64),
      null,
      new Date(Date.now() + 60_000),
      null,
      new Date(),
    );
    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(activeToken);

    const useCase = new RefreshSessionUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.tokenService,
      deps.unitOfWork,
    );

    const result = await useCase.execute({ refreshToken: 'old-raw-refresh' });

    expect(RefreshResponseSchema.safeParse(result).success).toBe(true);
    expect(deps.unitOfWork.execute).toHaveBeenCalledTimes(1);
    expect(deps.refreshTokenRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId, familyId }),
    );
    expect(deps.refreshTokenRepository.markRotated).toHaveBeenCalledWith(
      'tok-1',
      expect.any(String),
      expect.any(Date),
    );
  });

  it('revoca toda la familia y lanza RefreshTokenReuseDetectedError ante reuso de token revocado', async () => {
    const deps = createDeps();
    const revokedToken = new RefreshToken(
      'tok-1',
      userId,
      familyId,
      'c'.repeat(64),
      'tok-2',
      new Date(Date.now() + 60_000),
      new Date(),
      new Date(),
    );
    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(revokedToken);

    const useCase = new RefreshSessionUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.tokenService,
      deps.unitOfWork,
    );

    await expect(useCase.execute({ refreshToken: 'stolen-old-token' })).rejects.toThrow(
      RefreshTokenReuseDetectedError,
    );
    expect(deps.refreshTokenRepository.revokeFamily).toHaveBeenCalledWith(
      familyId,
      expect.any(Date),
    );
    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });

  it('lanza InvalidRefreshTokenError si el token no existe o está expirado', async () => {
    const deps = createDeps();
    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(null);

    const useCase = new RefreshSessionUseCase(
      deps.userRepository,
      deps.refreshTokenRepository,
      deps.tokenService,
      deps.unitOfWork,
    );

    await expect(useCase.execute({ refreshToken: 'unknown' })).rejects.toThrow(
      InvalidRefreshTokenError,
    );

    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(
      new RefreshToken(
        'tok-exp',
        userId,
        familyId,
        'c'.repeat(64),
        null,
        new Date(Date.now() - 1000),
        null,
        new Date(Date.now() - 5000),
      ),
    );

    await expect(useCase.execute({ refreshToken: 'expired' })).rejects.toThrow(
      InvalidRefreshTokenError,
    );
  });

  it('LogoutUseCase revoca la familia si existe y es idempotente si no existe', async () => {
    const deps = createDeps();
    const logoutUseCase = new LogoutUseCase(deps.refreshTokenRepository, deps.tokenService);

    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(null);
    await logoutUseCase.execute({ refreshToken: 'unknown' });
    expect(deps.refreshTokenRepository.revokeFamily).not.toHaveBeenCalled();

    vi.mocked(deps.refreshTokenRepository.findByTokenHash).mockResolvedValue(
      new RefreshToken(
        'tok-1',
        userId,
        familyId,
        'c'.repeat(64),
        null,
        new Date(Date.now() + 60_000),
        null,
        new Date(),
      ),
    );
    await logoutUseCase.execute({ refreshToken: 'valid' });
    expect(deps.refreshTokenRepository.revokeFamily).toHaveBeenCalledWith(
      familyId,
      expect.any(Date),
    );
  });
});

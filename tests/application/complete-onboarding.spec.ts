import { describe, expect, it, vi } from 'vitest';
import { UserProfileResponseSchema } from '@forja/domain';
import type { IUnitOfWork } from '@/common/contracts/unit-of-work.contract';
import { CompleteOnboardingUseCase } from '@/modules/profile/application/use-cases/complete-onboarding.use-case';
import { BodyWeightLog } from '@/modules/profile/domain/entities/body-weight-log.entity';
import { UserProfile } from '@/modules/profile/domain/entities/user-profile.entity';
import {
  ProfileAlreadyExistsError,
  UnderageUserError,
} from '@/modules/profile/domain/exceptions/profile.errors';
import type { IBodyWeightLogRepository } from '@/modules/profile/domain/ports/body-weight-log-repository.port';
import type { IUserProfileRepository } from '@/modules/profile/domain/ports/user-profile-repository.port';

describe('CompleteOnboardingUseCase', () => {
  const userId = '019ae8f9-5d80-7bcd-bf11-223344556677';

  const createDeps = () => {
    const profileRepository: IUserProfileRepository = {
      findByUserId: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(async (input) => {
        const now = new Date('2026-12-04T15:00:00.000Z');
        return new UserProfile(
          input.userId,
          input.birthDate,
          input.biologicalSex,
          input.heightCm,
          input.activityLevel,
          now,
          now,
        );
      }),
      update: vi.fn(),
    };
    const bodyWeightLogRepository: IBodyWeightLogRepository = {
      findById: vi.fn(),
      findLatestByUserId: vi.fn(),
      findAllByUserId: vi.fn(),
      countByUserId: vi.fn(),
      create: vi.fn().mockImplementation(async (input) => {
        return new BodyWeightLog(
          input.id,
          input.userId,
          input.weightKg,
          input.recordedAt,
          new Date('2026-12-04T15:00:00.000Z'),
        );
      }),
      deleteById: vi.fn(),
    };
    const unitOfWork: IUnitOfWork = {
      execute: vi.fn().mockImplementation(async (work) => work()),
    };

    return { profileRepository, bodyWeightLogRepository, unitOfWork };
  };

  it('persiste perfil y primer registro de peso en la misma IUnitOfWork', async () => {
    const deps = createDeps();
    const useCase = new CompleteOnboardingUseCase(
      deps.profileRepository,
      deps.bodyWeightLogRepository,
      deps.unitOfWork,
    );

    const result = await useCase.execute(userId, {
      birthDate: '1995-06-15',
      biologicalSex: 'MASCULINO',
      heightCm: 178,
      weightKg: 78.5,
      activityLevel: 'MODERADO',
    });

    expect(UserProfileResponseSchema.safeParse(result).success).toBe(true);
    expect(result.currentWeightKg).toBe(78.5);
    expect(deps.unitOfWork.execute).toHaveBeenCalledTimes(1);
    expect(deps.bodyWeightLogRepository.create).toHaveBeenCalledTimes(1);
  });

  it('lanza ProfileAlreadyExistsError si el usuario ya completó onboarding', async () => {
    const deps = createDeps();
    const now = new Date();
    vi.mocked(deps.profileRepository.findByUserId).mockResolvedValue(
      new UserProfile(userId, '1995-06-15', 'MASCULINO', 178, 'MODERADO', now, now),
    );

    const useCase = new CompleteOnboardingUseCase(
      deps.profileRepository,
      deps.bodyWeightLogRepository,
      deps.unitOfWork,
    );

    await expect(
      useCase.execute(userId, {
        birthDate: '1995-06-15',
        biologicalSex: 'MASCULINO',
        heightCm: 178,
        weightKg: 78.5,
        activityLevel: 'MODERADO',
      }),
    ).rejects.toThrow(ProfileAlreadyExistsError);
  });

  it('lanza UnderageUserError si el usuario es menor de 13 años', async () => {
    const deps = createDeps();
    const useCase = new CompleteOnboardingUseCase(
      deps.profileRepository,
      deps.bodyWeightLogRepository,
      deps.unitOfWork,
    );

    const tooYoungYear = new Date().getUTCFullYear() - 10;
    await expect(
      useCase.execute(userId, {
        birthDate: `${tooYoungYear}-01-01`,
        biologicalSex: 'FEMENINO',
        heightCm: 150,
        weightKg: 45,
        activityLevel: 'ACTIVO',
      }),
    ).rejects.toThrow(UnderageUserError);
    expect(deps.unitOfWork.execute).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { DeleteBodyWeightLogUseCase } from '@/modules/profile/application/use-cases/delete-body-weight-log.use-case';
import { LogBodyWeightUseCase } from '@/modules/profile/application/use-cases/log-body-weight.use-case';
import { UpdatePreferencesUseCase } from '@/modules/profile/application/use-cases/update-preferences.use-case';
import { UpdateProfileUseCase } from '@/modules/profile/application/use-cases/update-profile.use-case';
import { BodyWeightLog } from '@/modules/profile/domain/entities/body-weight-log.entity';
import { UserPreferences } from '@/modules/profile/domain/entities/user-preferences.entity';
import { UserProfile } from '@/modules/profile/domain/entities/user-profile.entity';
import {
  BodyWeightLogForbiddenError,
  BodyWeightLogNotFoundError,
  CannotDeleteLastBodyWeightLogError,
  ProfileNotFoundError,
  UnderageUserError,
  UserPreferencesNotFoundError,
} from '@/modules/profile/domain/exceptions/profile.errors';
import type { IBodyWeightLogRepository } from '@/modules/profile/domain/ports/body-weight-log-repository.port';
import type { IUserPreferencesRepository } from '@/modules/profile/domain/ports/user-preferences-repository.port';
import type { IUserProfileRepository } from '@/modules/profile/domain/ports/user-profile-repository.port';

describe('Profile management use cases', () => {
  const userId = '019ae8f9-5d80-7bcd-bf11-223344556677';
  const otherUserId = '019ae8f9-5d80-7bcd-bf11-999999999999';
  const now = new Date('2026-12-04T15:00:00.000Z');

  it('LogBodyWeightUseCase es idempotente por UUID propio y rechaza UUID ajeno', async () => {
    const ownLog = new BodyWeightLog(
      '019ae8f9-5d81-7000-8000-000000000001',
      userId,
      79.2,
      now,
      now,
    );
    const foreignLog = new BodyWeightLog(
      '019ae8f9-5d81-7000-8000-000000000002',
      otherUserId,
      65.0,
      now,
      now,
    );

    const repo: IBodyWeightLogRepository = {
      findById: vi.fn(),
      findLatestByUserId: vi.fn(),
      findAllByUserId: vi.fn(),
      countByUserId: vi.fn(),
      create: vi.fn(),
      deleteById: vi.fn(),
    };

    const useCase = new LogBodyWeightUseCase(repo);

    vi.mocked(repo.findById).mockResolvedValueOnce(ownLog);
    const replayed = await useCase.execute(userId, { id: ownLog.id, weightKg: 79.2 });
    expect(replayed.id).toBe(ownLog.id);
    expect(repo.create).not.toHaveBeenCalled();

    vi.mocked(repo.findById).mockResolvedValueOnce(foreignLog);
    await expect(useCase.execute(userId, { id: foreignLog.id, weightKg: 80 })).rejects.toThrow(
      BodyWeightLogForbiddenError,
    );
  });

  it('DeleteBodyWeightLogUseCase valida existencia, propiedad y mínimo de 1 registro con perfil activo', async () => {
    const log = new BodyWeightLog('log-1', userId, 78.5, now, now);
    const foreignLog = new BodyWeightLog('log-2', otherUserId, 65.0, now, now);
    const profile = new UserProfile(userId, '1995-06-15', 'MASCULINO', 178, 'MODERADO', now, now);

    const weightRepo: IBodyWeightLogRepository = {
      findById: vi.fn(),
      findLatestByUserId: vi.fn(),
      findAllByUserId: vi.fn(),
      countByUserId: vi.fn(),
      create: vi.fn(),
      deleteById: vi.fn().mockResolvedValue(undefined),
    };
    const profileRepo: IUserProfileRepository = {
      findByUserId: vi.fn().mockResolvedValue(profile),
      create: vi.fn(),
      update: vi.fn(),
    };

    const useCase = new DeleteBodyWeightLogUseCase(weightRepo, profileRepo);

    vi.mocked(weightRepo.findById).mockResolvedValueOnce(null);
    await expect(useCase.execute(userId, 'missing')).rejects.toThrow(BodyWeightLogNotFoundError);

    vi.mocked(weightRepo.findById).mockResolvedValueOnce(foreignLog);
    await expect(useCase.execute(userId, foreignLog.id)).rejects.toThrow(
      BodyWeightLogForbiddenError,
    );

    vi.mocked(weightRepo.findById).mockResolvedValueOnce(log);
    vi.mocked(weightRepo.countByUserId).mockResolvedValueOnce(1);
    await expect(useCase.execute(userId, log.id)).rejects.toThrow(
      CannotDeleteLastBodyWeightLogError,
    );

    vi.mocked(weightRepo.findById).mockResolvedValueOnce(log);
    vi.mocked(weightRepo.countByUserId).mockResolvedValueOnce(2);
    await useCase.execute(userId, log.id);
    expect(weightRepo.deleteById).toHaveBeenCalledWith(log.id);
  });

  it('UpdateProfileUseCase rechaza perfil inexistente o menor de 13 años y actualiza datos válidos', async () => {
    const profile = new UserProfile(userId, '1995-06-15', 'MASCULINO', 178, 'MODERADO', now, now);
    const updatedProfile = new UserProfile(
      userId,
      '1995-06-15',
      'MASCULINO',
      180,
      'ACTIVO',
      now,
      now,
    );
    const profileRepo: IUserProfileRepository = {
      findByUserId: vi.fn(),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue(updatedProfile),
    };
    const weightRepo: IBodyWeightLogRepository = {
      findById: vi.fn(),
      findLatestByUserId: vi
        .fn()
        .mockResolvedValue(new BodyWeightLog('log-1', userId, 79, now, now)),
      findAllByUserId: vi.fn(),
      countByUserId: vi.fn(),
      create: vi.fn(),
      deleteById: vi.fn(),
    };

    const useCase = new UpdateProfileUseCase(profileRepo, weightRepo);

    vi.mocked(profileRepo.findByUserId).mockResolvedValueOnce(null);
    await expect(useCase.execute(userId, { heightCm: 180 })).rejects.toThrow(ProfileNotFoundError);

    vi.mocked(profileRepo.findByUserId).mockResolvedValueOnce(profile);
    const tooYoungYear = new Date().getUTCFullYear() - 8;
    await expect(useCase.execute(userId, { birthDate: `${tooYoungYear}-01-01` })).rejects.toThrow(
      UnderageUserError,
    );

    vi.mocked(profileRepo.findByUserId).mockResolvedValueOnce(profile);
    const result = await useCase.execute(userId, { heightCm: 180, activityLevel: 'ACTIVO' });
    expect(result.heightCm).toBe(180);
    expect(result.currentWeightKg).toBe(79);
  });

  it('UpdatePreferencesUseCase actualiza preferencias existentes y lanza error si faltan', async () => {
    const existing = new UserPreferences(userId, 'kg', 'km', 8000, 4, now, now);
    const updated = new UserPreferences(userId, 'lb', 'mi', 10000, 5, now, now);
    const prefsRepo: IUserPreferencesRepository = {
      findByUserId: vi.fn(),
      create: vi.fn(),
      update: vi.fn().mockResolvedValue(updated),
    };

    const useCase = new UpdatePreferencesUseCase(prefsRepo);

    vi.mocked(prefsRepo.findByUserId).mockResolvedValueOnce(null);
    await expect(useCase.execute(userId, { weightUnit: 'lb' })).rejects.toThrow(
      UserPreferencesNotFoundError,
    );

    vi.mocked(prefsRepo.findByUserId).mockResolvedValueOnce(existing);
    const result = await useCase.execute(userId, {
      weightUnit: 'lb',
      distanceUnit: 'mi',
      dailyStepGoal: 10000,
      weeklyWorkoutDaysGoal: 5,
    });
    expect(result.weightUnit).toBe('lb');
    expect(result.dailyStepGoal).toBe(10000);
  });
});

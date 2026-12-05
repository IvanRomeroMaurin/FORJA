import { describe, expect, it } from 'vitest';
import { generateUuidV7 } from '@forja/domain';
import type { IUnitOfWork } from '../../apps/api/src/common/contracts/unit-of-work.contract';
import type {
  IUserProfileReaderContract,
  UserBiometricSnapshot,
} from '../../apps/api/src/common/contracts/user-profile-reader.contract';
import { DeleteCardioSessionUseCase } from '../../apps/api/src/modules/activity/application/use-cases/delete-cardio-session.use-case';
import { GetCardioSessionUseCase } from '../../apps/api/src/modules/activity/application/use-cases/get-cardio-session.use-case';
import { ListDailyStepsUseCase } from '../../apps/api/src/modules/activity/application/use-cases/list-daily-steps.use-case';
import { SaveCardioSessionUseCase } from '../../apps/api/src/modules/activity/application/use-cases/save-cardio-session.use-case';
import { UpdateCardioSessionUseCase } from '../../apps/api/src/modules/activity/application/use-cases/update-cardio-session.use-case';
import { UpsertDailyStepsUseCase } from '../../apps/api/src/modules/activity/application/use-cases/upsert-daily-steps.use-case';
import { CardioIntervalEntity } from '../../apps/api/src/modules/activity/domain/entities/cardio-interval.entity';
import { CardioSessionEntity } from '../../apps/api/src/modules/activity/domain/entities/cardio-session.entity';
import { DailyStepLogEntity } from '../../apps/api/src/modules/activity/domain/entities/daily-step-log.entity';
import {
  ActivityProfileIncompleteError,
  CardioSessionForbiddenError,
  CardioSessionNotFoundError,
} from '../../apps/api/src/modules/activity/domain/exceptions/activity.errors';
import type {
  ICardioRepository,
  SaveCardioSessionRecord,
} from '../../apps/api/src/modules/activity/domain/ports/cardio-repository.port';
import type {
  IStepLogRepository,
  UpsertDailyStepLogRecord,
} from '../../apps/api/src/modules/activity/domain/ports/step-log-repository.port';
import { DOMAIN_ERROR_HTTP_MAP } from '../../apps/api/src/common/filters/domain-exception.filter';

const USER = generateUuidV7();
const OTHER_USER = generateUuidV7();

const unitOfWork: IUnitOfWork = { execute: (work) => work() };

function profileReader(weightKg: number | null = 70, present = true): IUserProfileReaderContract {
  const snapshot: UserBiometricSnapshot = {
    userId: USER,
    birthDate: '1995-05-05',
    biologicalSex: 'MASCULINO',
    heightCm: 180,
    activityLevel: 'MODERADO',
    currentWeightKg: weightKg,
  };
  return {
    hasCompletedOnboarding: async () => present,
    getBiometricSnapshot: async () => (present ? snapshot : null),
  };
}

function inMemoryCardioRepo() {
  const sessions = new Map<string, CardioSessionEntity>();
  const toEntity = (r: SaveCardioSessionRecord, createdAt = new Date()) =>
    new CardioSessionEntity(
      r.id,
      r.userId,
      r.discipline,
      r.mode,
      r.startedAt,
      r.durationSeconds,
      r.distanceKm,
      r.rpe,
      r.bodyWeightKgSnapshot,
      r.estimatedCaloriesKcal,
      r.notes,
      r.intervals.map(
        (i) =>
          new CardioIntervalEntity(i.id, i.orderIndex, i.kind, i.durationSeconds, i.distanceMeters),
      ),
      createdAt,
      new Date(),
      r.routePoints,
    );
  const repo: ICardioRepository = {
    findById: async (id) => sessions.get(id) ?? null,
    listByUser: async (userId, limit, offset) =>
      [...sessions.values()].filter((s) => s.userId === userId).slice(offset, offset + limit),
    create: async (r) => {
      const entity = toEntity(r);
      sessions.set(r.id, entity);
      return entity;
    },
    update: async (r) => {
      const entity = toEntity(r, sessions.get(r.id)?.createdAt);
      sessions.set(r.id, entity);
      return entity;
    },
    deleteById: async (id) => {
      sessions.delete(id);
    },
  };
  return { repo, sessions };
}

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    id: generateUuidV7(),
    discipline: 'TROTE' as const,
    mode: 'MANUAL' as const,
    startedAt: '2026-12-04T10:00:00.000Z',
    durationSeconds: 1800,
    distanceKm: 5,
    rpe: 7,
    notes: null,
    intervals: [],
    ...overrides,
  };
}

describe('SaveCardioSessionUseCase', () => {
  it('stores the session with derived calories and weight snapshot, and exposes pace and speed', async () => {
    const { repo } = inMemoryCardioRepo();
    const useCase = new SaveCardioSessionUseCase(repo, profileReader(70), unitOfWork);

    const dto = await useCase.execute(
      USER,
      validInput({
        routePoints: [
          { lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 },
          { lat: -34.59, lon: -58.38, elapsedSeconds: 300, distanceMeters: 1000 },
        ],
      }),
    );
    expect(dto.routePoints).toHaveLength(2);

    expect(dto.estimatedCaloriesKcal).toBe(280);
    expect(dto.bodyWeightKgSnapshot).toBe(70);
    expect(dto.paceMinPerKm).toBe(6);
    expect(dto.speedKmh).toBe(10);
  });

  it('persists intervals', async () => {
    const { repo, sessions } = inMemoryCardioRepo();
    const useCase = new SaveCardioSessionUseCase(repo, profileReader(), unitOfWork);
    const input = validInput({
      discipline: 'SPRINT',
      intervals: [
        {
          id: generateUuidV7(),
          orderIndex: 0,
          kind: 'EFFORT',
          durationSeconds: 20,
          distanceMeters: 100,
        },
        { id: generateUuidV7(), orderIndex: 1, kind: 'REST', durationSeconds: 60 },
      ],
    });

    await useCase.execute(USER, input);

    const stored = sessions.get(input.id);
    expect(stored?.intervals).toHaveLength(2);
    expect(stored?.intervals[1]?.distanceMeters).toBeNull();
  });

  it('is idempotent: a retried id returns the stored session without duplicating', async () => {
    const { repo, sessions } = inMemoryCardioRepo();
    const useCase = new SaveCardioSessionUseCase(repo, profileReader(), unitOfWork);
    const input = validInput();

    await useCase.execute(USER, input);
    const retried = await useCase.execute(USER, { ...input, durationSeconds: 60 });

    expect(sessions.size).toBe(1);
    expect(retried.durationSeconds).toBe(1800);
  });

  it('rejects a retry of an id that belongs to another user', async () => {
    const { repo } = inMemoryCardioRepo();
    const useCase = new SaveCardioSessionUseCase(repo, profileReader(), unitOfWork);
    const input = validInput();
    await useCase.execute(OTHER_USER, input);

    await expect(useCase.execute(USER, input)).rejects.toThrow(CardioSessionForbiddenError);
  });

  it('stores zero calories when the user has no weight on file', async () => {
    const { repo } = inMemoryCardioRepo();
    const useCase = new SaveCardioSessionUseCase(repo, profileReader(null), unitOfWork);

    const dto = await useCase.execute(
      USER,
      validInput({
        routePoints: [
          { lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 },
          { lat: -34.59, lon: -58.38, elapsedSeconds: 300, distanceMeters: 1000 },
        ],
      }),
    );
    expect(dto.routePoints).toHaveLength(2);

    expect(dto.estimatedCaloriesKcal).toBe(0);
    expect(dto.bodyWeightKgSnapshot).toBeNull();
  });
});

describe('Get / Update / Delete cardio session', () => {
  async function seeded() {
    const { repo, sessions } = inMemoryCardioRepo();
    const input = validInput();
    await new SaveCardioSessionUseCase(repo, profileReader(70), unitOfWork).execute(USER, input);
    return { repo, sessions, id: input.id };
  }

  it('gets an owned session and rejects missing or foreign ones', async () => {
    const { repo, id } = await seeded();
    const useCase = new GetCardioSessionUseCase(repo);

    await expect(useCase.execute(USER, id)).resolves.toMatchObject({ id });
    await expect(useCase.execute(USER, generateUuidV7())).rejects.toThrow(
      CardioSessionNotFoundError,
    );
    await expect(useCase.execute(OTHER_USER, id)).rejects.toThrow(CardioSessionForbiddenError);
  });

  it('updates keeping the historical weight snapshot and recalculating calories', async () => {
    const { repo, id } = await seeded();
    // El usuario pesa 90 kg hoy, pero la sesión se registró a 70 kg.
    const useCase = new UpdateCardioSessionUseCase(repo, profileReader(90), unitOfWork);

    const { id: _ignored, ...body } = validInput({ durationSeconds: 3600, rpe: 7 });
    const dto = await useCase.execute(USER, id, body);

    expect(dto.bodyWeightKgSnapshot).toBe(70);
    expect(dto.estimatedCaloriesKcal).toBe(560);
    expect(dto.durationSeconds).toBe(3600);
  });

  it('replaces intervals on update', async () => {
    const { repo, sessions, id } = await seeded();
    const useCase = new UpdateCardioSessionUseCase(repo, profileReader(), unitOfWork);
    const { id: _ignored, ...body } = validInput({
      intervals: [{ id: generateUuidV7(), orderIndex: 0, kind: 'EFFORT', durationSeconds: 30 }],
    });

    await useCase.execute(USER, id, body);

    expect(sessions.get(id)?.intervals).toHaveLength(1);
  });

  it('rejects update of missing or foreign sessions', async () => {
    const { repo, id } = await seeded();
    const useCase = new UpdateCardioSessionUseCase(repo, profileReader(), unitOfWork);
    const { id: _ignored, ...body } = validInput();

    await expect(useCase.execute(USER, generateUuidV7(), body)).rejects.toThrow(
      CardioSessionNotFoundError,
    );
    await expect(useCase.execute(OTHER_USER, id, body)).rejects.toThrow(
      CardioSessionForbiddenError,
    );
  });

  it('deletes an owned session and rejects missing or foreign ones', async () => {
    const { repo, sessions, id } = await seeded();
    const useCase = new DeleteCardioSessionUseCase(repo);

    await expect(useCase.execute(OTHER_USER, id)).rejects.toThrow(CardioSessionForbiddenError);
    await expect(useCase.execute(USER, generateUuidV7())).rejects.toThrow(
      CardioSessionNotFoundError,
    );
    await useCase.execute(USER, id);
    expect(sessions.size).toBe(0);
  });
});

function inMemoryStepRepo() {
  const logs = new Map<string, DailyStepLogEntity>();
  const repo: IStepLogRepository = {
    upsert: async (r: UpsertDailyStepLogRecord) => {
      const key = `${r.userId}:${r.date}`;
      const previous = logs.get(key);
      const entity = new DailyStepLogEntity(
        previous?.id ?? generateUuidV7(),
        r.userId,
        r.date,
        r.steps,
        r.source,
        r.distanceKm,
        r.estimatedCaloriesKcal,
        previous?.createdAt ?? new Date(),
        new Date(),
      );
      logs.set(key, entity);
      return entity;
    },
    listByRange: async (userId, from, to) =>
      [...logs.values()].filter((l) => l.userId === userId && l.date >= from && l.date <= to),
  };
  return { repo, logs };
}

describe('Daily steps', () => {
  it('computes distance and calories from the biometric snapshot', async () => {
    const { repo } = inMemoryStepRepo();
    const useCase = new UpsertDailyStepsUseCase(repo, profileReader(70));

    const dto = await useCase.execute(USER, '2026-12-04', { steps: 10000, source: 'MANUAL' });

    // zancada 180 × 0.415 = 74.7 cm → 7.47 km; 0.57 × 70 × 7.47 = 298
    expect(dto.distanceKm).toBe(7.47);
    expect(dto.estimatedCaloriesKcal).toBe(298);
  });

  it('upserts by (user, date) instead of creating duplicates', async () => {
    const { repo, logs } = inMemoryStepRepo();
    const useCase = new UpsertDailyStepsUseCase(repo, profileReader());

    const first = await useCase.execute(USER, '2026-12-04', { steps: 3000, source: 'MANUAL' });
    const second = await useCase.execute(USER, '2026-12-04', {
      steps: 9000,
      source: 'HEALTH_CONNECT',
    });

    expect(logs.size).toBe(1);
    expect(second.id).toBe(first.id);
    expect(second.steps).toBe(9000);
    expect(second.source).toBe('HEALTH_CONNECT');
  });

  it('reports zero calories when weight is unknown but still estimates distance', async () => {
    const { repo } = inMemoryStepRepo();
    const dto = await new UpsertDailyStepsUseCase(repo, profileReader(null)).execute(
      USER,
      '2026-12-04',
      { steps: 5000, source: 'MANUAL' },
    );
    expect(dto.estimatedCaloriesKcal).toBe(0);
    expect(dto.distanceKm).toBeGreaterThan(0);
  });

  it('fails when the user has no biometric profile', async () => {
    const { repo } = inMemoryStepRepo();
    const useCase = new UpsertDailyStepsUseCase(repo, profileReader(70, false));

    await expect(
      useCase.execute(USER, '2026-12-04', { steps: 100, source: 'MANUAL' }),
    ).rejects.toThrow(ActivityProfileIncompleteError);
  });

  it('lists only the requesting user logs inside the range', async () => {
    const { repo } = inMemoryStepRepo();
    const upsert = new UpsertDailyStepsUseCase(repo, profileReader());
    await upsert.execute(USER, '2026-12-01', { steps: 1000, source: 'MANUAL' });
    await upsert.execute(USER, '2026-12-05', { steps: 2000, source: 'MANUAL' });
    await upsert.execute(USER, '2026-12-20', { steps: 3000, source: 'MANUAL' });
    await upsert.execute(OTHER_USER, '2026-12-02', { steps: 4000, source: 'MANUAL' });

    const result = await new ListDailyStepsUseCase(repo).execute(USER, {
      from: '2026-12-01',
      to: '2026-12-07',
    });

    expect(result.map((r) => r.date)).toEqual(['2026-12-01', '2026-12-05']);
  });
});

describe('DOMAIN_ERROR_HTTP_MAP (activity)', () => {
  it('maps every activity error explicitly', () => {
    expect(DOMAIN_ERROR_HTTP_MAP.CardioSessionNotFoundError).toBe(404);
    expect(DOMAIN_ERROR_HTTP_MAP.CardioSessionForbiddenError).toBe(403);
    expect(DOMAIN_ERROR_HTTP_MAP.ActivityProfileIncompleteError).toBe(409);
  });
});

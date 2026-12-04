import { describe, expect, it } from 'vitest';
import { generateUuidV7 } from '@forja/domain';
import type { IExerciseLookupContract } from '../../apps/api/src/common/contracts/exercise-lookup.contract';
import type { IUnitOfWork } from '../../apps/api/src/common/contracts/unit-of-work.contract';
import type { IUserProfileReaderContract } from '../../apps/api/src/common/contracts/user-profile-reader.contract';
import { DeleteWorkoutSessionUseCase } from '../../apps/api/src/modules/workouts/application/use-cases/delete-workout-session.use-case';
import { SaveWorkoutSessionUseCase } from '../../apps/api/src/modules/workouts/application/use-cases/save-workout-session.use-case';
import { UpdateWorkoutSessionUseCase } from '../../apps/api/src/modules/workouts/application/use-cases/update-workout-session.use-case';
import { PersonalRecordEntity } from '../../apps/api/src/modules/workouts/domain/entities/personal-record.entity';
import { WorkoutSessionExerciseEntity } from '../../apps/api/src/modules/workouts/domain/entities/workout-session-exercise.entity';
import { WorkoutSessionEntity } from '../../apps/api/src/modules/workouts/domain/entities/workout-session.entity';
import { WorkoutSetEntity } from '../../apps/api/src/modules/workouts/domain/entities/workout-set.entity';
import {
  WorkoutExerciseNotFoundError,
  WorkoutSessionForbiddenError,
  WorkoutSessionNotFoundError,
} from '../../apps/api/src/modules/workouts/domain/exceptions/workout.errors';
import type {
  HistoricalExerciseSet,
  IWorkoutRepository,
  SaveWorkoutSessionRecord,
  UpsertPersonalRecordInput,
} from '../../apps/api/src/modules/workouts/domain/ports/workout-repository.port';

function createInMemoryWorkoutRepo(): {
  repo: IWorkoutRepository;
  sessions: Map<string, WorkoutSessionEntity>;
  prs: PersonalRecordEntity[];
} {
  const sessions = new Map<string, WorkoutSessionEntity>();
  let prs: PersonalRecordEntity[] = [];

  const toEntity = (record: SaveWorkoutSessionRecord, existing?: WorkoutSessionEntity) =>
    new WorkoutSessionEntity(
      record.id,
      record.userId,
      record.routineId,
      record.routineDayId,
      record.title,
      record.startedAt,
      record.finishedAt,
      record.durationMinutes,
      record.rpe,
      record.bodyWeightKgSnapshot,
      record.totalEffectiveVolumeKg,
      record.estimatedCaloriesKcal,
      record.notes,
      record.exercises.map(
        (ex) =>
          new WorkoutSessionExerciseEntity(
            ex.id,
            ex.exerciseId,
            ex.orderIndex,
            ex.restSeconds,
            ex.notes,
            ex.sets.map(
              (s) =>
                new WorkoutSetEntity(
                  s.id,
                  s.setNumber,
                  s.setType,
                  s.weightKg,
                  s.reps,
                  s.completed,
                  s.completedAt,
                ),
            ),
          ),
      ),
      existing?.createdAt ?? new Date(),
      new Date(),
    );

  const repo: IWorkoutRepository = {
    async findById(sessionId) {
      return sessions.get(sessionId) ?? null;
    },
    async listByUser(userId, limit, offset) {
      return Array.from(sessions.values())
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime())
        .slice(offset, offset + limit);
    },
    async create(record) {
      const entity = toEntity(record);
      sessions.set(entity.id, entity);
      return entity;
    },
    async update(record) {
      const entity = toEntity(record, sessions.get(record.id));
      sessions.set(entity.id, entity);
      return entity;
    },
    async deleteById(sessionId) {
      sessions.delete(sessionId);
    },
    async listPersonalRecordsByUser(userId, exerciseIds) {
      return prs.filter(
        (p) =>
          p.userId === userId &&
          (!exerciseIds || exerciseIds.length === 0 || exerciseIds.includes(p.exerciseId)),
      );
    },
    async listSetsByUserAndExercises(userId, exerciseIds) {
      const rows: HistoricalExerciseSet[] = [];
      for (const session of sessions.values()) {
        if (session.userId !== userId) {
          continue;
        }
        for (const ex of session.exercises) {
          if (!exerciseIds.includes(ex.exerciseId)) {
            continue;
          }
          for (const set of ex.sets) {
            rows.push({
              setId: set.id,
              exerciseId: ex.exerciseId,
              workoutSessionId: session.id,
              achievedAt: session.finishedAt,
              weightKg: set.weightKg,
              reps: set.reps,
              setType: set.setType,
              completed: set.completed,
            });
          }
        }
      }
      return rows;
    },
    async replacePersonalRecordsForExercises(
      userId,
      exerciseIds,
      records: readonly UpsertPersonalRecordInput[],
    ) {
      prs = prs.filter((p) => !(p.userId === userId && exerciseIds.includes(p.exerciseId)));
      for (const rec of records) {
        prs.push(
          new PersonalRecordEntity(
            rec.id,
            rec.userId,
            rec.exerciseId,
            rec.recordType,
            rec.value,
            rec.workoutSetId,
            rec.workoutSessionId,
            rec.achievedAt,
            new Date(),
          ),
        );
      }
    },
    async findLastPerformanceForExercise() {
      return null;
    },
  };

  return {
    repo,
    sessions,
    get prs() {
      return prs;
    },
  };
}

const passthroughUow: IUnitOfWork = {
  execute: async <T>(work: () => Promise<T>) => work(),
};

describe('Módulo 4 — Workouts Use Cases', () => {
  const userId = generateUuidV7();
  const otherUserId = generateUuidV7();
  const benchId = generateUuidV7();

  const exerciseLookup: IExerciseLookupContract = {
    async findVisibleByIds(_actor, ids) {
      return ids
        .filter((id) => id === benchId)
        .map((id) => ({
          id,
          userId: null,
          name: 'Press de banca',
          primaryMuscleGroup: 'PECHO',
          exerciseType: 'COMPUESTO',
          equipment: 'BARRA',
          archivedAt: null,
        }));
    },
  };

  const profileReader: IUserProfileReaderContract = {
    async hasCompletedOnboarding() {
      return true;
    },
    async getBiometricSnapshot() {
      return {
        userId,
        birthDate: '1996-05-10',
        biologicalSex: 'MASCULINO',
        heightCm: 178,
        activityLevel: 'MODERADO',
        currentWeightKg: 80,
      };
    },
  };

  it('saves session, excludes CALENTAMIENTO from volume/PRs, computes calories and detects PRs', async () => {
    const store = createInMemoryWorkoutRepo();
    const saveUseCase = new SaveWorkoutSessionUseCase(
      store.repo,
      exerciseLookup,
      profileReader,
      passthroughUow,
    );

    const sessionId = generateUuidV7();
    const warmupSetId = generateUuidV7();
    const workingSetId = generateUuidV7();

    const result = await saveUseCase.execute(userId, {
      id: sessionId,
      title: 'Día 1: Empuje',
      startedAt: '2026-12-04T10:00:00.000Z',
      finishedAt: '2026-12-04T11:00:00.000Z',
      rpe: 8,
      notes: 'Muy buenas sensaciones',
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 120,
          sets: [
            {
              id: warmupSetId,
              setNumber: 1,
              setType: 'CALENTAMIENTO',
              weightKg: 120,
              reps: 10,
              completed: true,
            },
            {
              id: workingSetId,
              setNumber: 2,
              setType: 'EFECTIVA',
              weightKg: 90,
              reps: 8,
              completed: true,
            },
          ],
        },
      ],
    });

    // CALENTAMIENTO (120×10) no suma volumen ni gana PR frente a EFECTIVA (90×8)
    expect(result.session.totalEffectiveVolumeKg).toBe(720);
    // RPE 8 → MET 6.0 × 80 kg × (60 / 60) = 480 kcal
    expect(result.session.estimatedCaloriesKcal).toBe(480);
    expect(result.session.bodyWeightKgSnapshot).toBe(80);
    expect(result.newPersonalRecords).toHaveLength(2);
    expect(result.newPersonalRecords.find((p) => p.recordType === 'MAX_WEIGHT')?.value).toBe(90);
    expect(result.newPersonalRecords.find((p) => p.recordType === 'MAX_WEIGHT')?.workoutSetId).toBe(
      workingSetId,
    );

    // Idempotencia ante reintento offline con el mismo UUID
    const retry = await saveUseCase.execute(userId, {
      id: sessionId,
      title: 'Día 1: Empuje',
      startedAt: '2026-12-04T10:00:00.000Z',
      finishedAt: '2026-12-04T11:00:00.000Z',
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 120,
          sets: [],
        },
      ],
    });
    expect(retry.session.id).toBe(sessionId);
    expect(retry.newPersonalRecords).toEqual([]);
  });

  it('recalculates PRs downwards when editing or deleting a record-holding session', async () => {
    const store = createInMemoryWorkoutRepo();
    const saveUseCase = new SaveWorkoutSessionUseCase(
      store.repo,
      exerciseLookup,
      profileReader,
      passthroughUow,
    );
    const updateUseCase = new UpdateWorkoutSessionUseCase(
      store.repo,
      exerciseLookup,
      profileReader,
      passthroughUow,
    );
    const deleteUseCase = new DeleteWorkoutSessionUseCase(store.repo, passthroughUow);

    const session1Id = generateUuidV7();
    const session2Id = generateUuidV7();

    await saveUseCase.execute(userId, {
      id: session1Id,
      title: 'Sesión 1',
      startedAt: '2026-12-01T10:00:00.000Z',
      finishedAt: '2026-12-01T10:45:00.000Z',
      rpe: 6,
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 90,
          sets: [
            {
              id: generateUuidV7(),
              setNumber: 1,
              setType: 'EFECTIVA',
              weightKg: 80,
              reps: 8,
              completed: true,
            },
          ],
        },
      ],
    });

    await saveUseCase.execute(userId, {
      id: session2Id,
      title: 'Sesión 2 (nuevo PR)',
      startedAt: '2026-12-03T10:00:00.000Z',
      finishedAt: '2026-12-03T10:45:00.000Z',
      rpe: 9,
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 90,
          sets: [
            {
              id: generateUuidV7(),
              setNumber: 1,
              setType: 'EFECTIVA',
              weightKg: 100,
              reps: 5,
              completed: true,
            },
          ],
        },
      ],
    });

    expect(store.prs.find((p) => p.recordType === 'MAX_WEIGHT')?.value).toBe(100);

    // Editamos sesión 2 bajando el peso a 85 kg -> PR se recalcula a 85 kg
    await updateUseCase.execute(userId, session2Id, {
      title: 'Sesión 2 corregida',
      startedAt: '2026-12-03T10:00:00.000Z',
      finishedAt: '2026-12-03T10:45:00.000Z',
      rpe: 7,
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 90,
          sets: [
            {
              id: generateUuidV7(),
              setNumber: 1,
              setType: 'EFECTIVA',
              weightKg: 85,
              reps: 5,
              completed: true,
            },
          ],
        },
      ],
    });
    expect(store.prs.find((p) => p.recordType === 'MAX_WEIGHT')?.value).toBe(85);

    // Borramos sesión 2 -> PR vuelve al récord de sesión 1 (80 kg)
    await deleteUseCase.execute(userId, session2Id);
    expect(store.prs.find((p) => p.recordType === 'MAX_WEIGHT')?.value).toBe(80);

    // Borramos sesión 1 -> PRs quedan vacíos
    await deleteUseCase.execute(userId, session1Id);
    expect(store.prs).toHaveLength(0);
  });

  it('rejects unknown exercises, missing sessions and cross-user access', async () => {
    const store = createInMemoryWorkoutRepo();
    const saveUseCase = new SaveWorkoutSessionUseCase(
      store.repo,
      exerciseLookup,
      profileReader,
      passthroughUow,
    );
    const deleteUseCase = new DeleteWorkoutSessionUseCase(store.repo, passthroughUow);

    await expect(
      saveUseCase.execute(userId, {
        id: generateUuidV7(),
        title: 'Con ejercicio inexistente',
        startedAt: '2026-12-04T10:00:00.000Z',
        finishedAt: '2026-12-04T10:30:00.000Z',
        exercises: [
          {
            id: generateUuidV7(),
            exerciseId: generateUuidV7(),
            orderIndex: 0,
            restSeconds: 90,
            sets: [],
          },
        ],
      }),
    ).rejects.toBeInstanceOf(WorkoutExerciseNotFoundError);

    const sessionId = generateUuidV7();
    await saveUseCase.execute(userId, {
      id: sessionId,
      title: 'Propia',
      startedAt: '2026-12-04T10:00:00.000Z',
      finishedAt: '2026-12-04T10:30:00.000Z',
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: benchId,
          orderIndex: 0,
          restSeconds: 90,
          sets: [],
        },
      ],
    });

    await expect(deleteUseCase.execute(otherUserId, sessionId)).rejects.toBeInstanceOf(
      WorkoutSessionForbiddenError,
    );
    await expect(deleteUseCase.execute(userId, generateUuidV7())).rejects.toBeInstanceOf(
      WorkoutSessionNotFoundError,
    );
  });
});

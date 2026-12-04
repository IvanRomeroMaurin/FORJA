import { describe, expect, it, vi } from 'vitest';
import type { IUnitOfWork } from '@/common/contracts/unit-of-work.contract';
import { ArchiveCustomExerciseUseCase } from '@/modules/exercises/application/use-cases/archive-custom-exercise.use-case';
import { CreateCustomExerciseUseCase } from '@/modules/exercises/application/use-cases/create-custom-exercise.use-case';
import { UpdateCustomExerciseUseCase } from '@/modules/exercises/application/use-cases/update-custom-exercise.use-case';
import { Exercise } from '@/modules/exercises/domain/entities/exercise.entity';
import {
  ExerciseAlreadyArchivedError,
  ExerciseForbiddenError,
  ExerciseNotFoundError,
  InvalidSecondaryMusclesError,
} from '@/modules/exercises/domain/exceptions/exercise.errors';
import type { IExerciseRepository } from '@/modules/exercises/domain/ports/exercise-repository.port';

describe('Exercises module use cases', () => {
  const userId = '019ae8f9-5d80-7bcd-bf11-223344556677';
  const otherUserId = '019ae8f9-5d80-7bcd-bf11-999999999999';
  const now = new Date('2026-12-04T15:00:00.000Z');

  const globalExercise = new Exercise(
    '01950000-0001-7000-8000-000000000001',
    null,
    'press-banca-plano-barra',
    'Press de banca plano con barra',
    'PECHO',
    ['TRICEPS'],
    'COMPUESTO',
    'BARRA',
    'Descripción',
    null,
    now,
    now,
  );

  const ownCustom = new Exercise(
    '019ae8f9-5d91-7000-8000-000000000001',
    userId,
    null,
    'Remo Hammer propio',
    'ESPALDA',
    ['BICEPS'],
    'COMPUESTO',
    'MAQUINA',
    null,
    null,
    now,
    now,
  );

  const foreignCustom = new Exercise(
    '019ae8f9-5d91-7000-8000-000000000002',
    otherUserId,
    null,
    'Ejercicio ajeno',
    'PECHO',
    [],
    'AISLAMIENTO',
    'MAQUINA',
    null,
    null,
    now,
    now,
  );

  const createDeps = () => {
    const repo: IExerciseRepository = {
      findById: vi.fn(),
      findVisibleForUser: vi.fn(),
      findVisibleByIds: vi.fn(),
      createCustom: vi.fn().mockResolvedValue(ownCustom),
      updateCustom: vi.fn().mockResolvedValue(ownCustom),
      archiveCustom: vi
        .fn()
        .mockResolvedValue(
          new Exercise(
            ownCustom.id,
            ownCustom.userId,
            null,
            ownCustom.name,
            ownCustom.primaryMuscleGroup,
            ownCustom.secondaryMuscleGroups,
            ownCustom.exerciseType,
            ownCustom.equipment,
            ownCustom.description,
            now,
            now,
            now,
          ),
        ),
    };
    const unitOfWork: IUnitOfWork = {
      execute: vi.fn().mockImplementation(async (work) => work()),
    };
    return { repo, unitOfWork };
  };

  it('CreateCustomExerciseUseCase es idempotente por UUID propio y rechaza UUID global/ajeno', async () => {
    const { repo, unitOfWork } = createDeps();
    const useCase = new CreateCustomExerciseUseCase(repo, unitOfWork);

    vi.mocked(repo.findById).mockResolvedValueOnce(ownCustom);
    const replayed = await useCase.execute(userId, {
      id: ownCustom.id,
      name: ownCustom.name,
      primaryMuscleGroup: 'ESPALDA',
      secondaryMuscleGroups: ['BICEPS'],
      exerciseType: 'COMPUESTO',
      equipment: 'MAQUINA',
    });
    expect(replayed.id).toBe(ownCustom.id);
    expect(repo.createCustom).not.toHaveBeenCalled();

    vi.mocked(repo.findById).mockResolvedValueOnce(foreignCustom);
    await expect(
      useCase.execute(userId, {
        id: foreignCustom.id,
        name: 'Intento colisión',
        primaryMuscleGroup: 'PECHO',
        secondaryMuscleGroups: [],
        exerciseType: 'AISLAMIENTO',
        equipment: 'MAQUINA',
      }),
    ).rejects.toThrow(ExerciseForbiddenError);
  });

  it('UpdateCustomExerciseUseCase protege ejercicios globales, ajenos, archivados e invariantes de músculos', async () => {
    const { repo, unitOfWork } = createDeps();
    const useCase = new UpdateCustomExerciseUseCase(repo, unitOfWork);

    vi.mocked(repo.findById).mockResolvedValueOnce(null);
    await expect(useCase.execute(userId, 'missing', { name: 'Nuevo' })).rejects.toThrow(
      ExerciseNotFoundError,
    );

    vi.mocked(repo.findById).mockResolvedValueOnce(globalExercise);
    await expect(useCase.execute(userId, globalExercise.id, { name: 'Hack' })).rejects.toThrow(
      ExerciseForbiddenError,
    );

    vi.mocked(repo.findById).mockResolvedValueOnce(ownCustom);
    await expect(
      useCase.execute(userId, ownCustom.id, { primaryMuscleGroup: 'BICEPS' }),
    ).rejects.toThrow(InvalidSecondaryMusclesError);

    vi.mocked(repo.findById).mockResolvedValueOnce(ownCustom);
    const updated = await useCase.execute(userId, ownCustom.id, { name: 'Remo Hammer v2' });
    expect(updated.id).toBe(ownCustom.id);
    expect(unitOfWork.execute).toHaveBeenCalledTimes(1);
  });

  it('ArchiveCustomExerciseUseCase archiva ejercicios propios y rechaza globales o ya archivados', async () => {
    const { repo } = createDeps();
    const useCase = new ArchiveCustomExerciseUseCase(repo);

    vi.mocked(repo.findById).mockResolvedValueOnce(globalExercise);
    await expect(useCase.execute(userId, globalExercise.id)).rejects.toThrow(
      ExerciseForbiddenError,
    );

    const archived = new Exercise(
      ownCustom.id,
      userId,
      null,
      ownCustom.name,
      ownCustom.primaryMuscleGroup,
      ownCustom.secondaryMuscleGroups,
      ownCustom.exerciseType,
      ownCustom.equipment,
      null,
      now,
      now,
      now,
    );
    vi.mocked(repo.findById).mockResolvedValueOnce(archived);
    await expect(useCase.execute(userId, archived.id)).rejects.toThrow(
      ExerciseAlreadyArchivedError,
    );

    vi.mocked(repo.findById).mockResolvedValueOnce(ownCustom);
    const result = await useCase.execute(userId, ownCustom.id);
    expect(result.archivedAt).not.toBeNull();
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { IExerciseLookupContract } from '@/common/contracts/exercise-lookup.contract';
import type { IUnitOfWork } from '@/common/contracts/unit-of-work.contract';
import { ActivateRoutineUseCase } from '@/modules/routines/application/use-cases/activate-routine.use-case';
import { CloneRoutineTemplateUseCase } from '@/modules/routines/application/use-cases/clone-routine-template.use-case';
import { CreateRoutineUseCase } from '@/modules/routines/application/use-cases/create-routine.use-case';
import { UpdateRoutineUseCase } from '@/modules/routines/application/use-cases/update-routine.use-case';
import {
  Routine,
  RoutineDay,
  RoutineDayExercise,
} from '@/modules/routines/domain/entities/routine.entity';
import {
  RoutineAlreadyArchivedError,
  RoutineExerciseNotFoundError,
  RoutineForbiddenError,
  RoutineNotFoundError,
} from '@/modules/routines/domain/exceptions/routine.errors';
import type { IRoutineRepository } from '@/modules/routines/domain/ports/routine-repository.port';

describe('Routines module use cases', () => {
  const userId = '019ae8f9-5d80-7bcd-bf11-223344556677';
  const exerciseId = '01950000-0001-7000-8000-000000000001';
  const now = new Date('2026-12-04T15:00:00.000Z');

  const templateRoutine = new Routine(
    '01951000-0001-7000-8000-000000000001',
    null,
    'push-pull-legs',
    'Push / Pull / Legs',
    'Plantilla',
    true,
    false,
    null,
    now,
    now,
    [
      new RoutineDay('day-t1', '01951000-0001-7000-8000-000000000001', 'Empuje', 0, null, [
        new RoutineDayExercise('ex-t1', 'day-t1', exerciseId, 0, 4, 6, 8, 120, null),
      ]),
    ],
  );

  const ownRoutine = new Routine(
    '019ae8f9-5db0-7000-8000-000000000001',
    userId,
    null,
    'Mi PPL',
    null,
    false,
    false,
    null,
    now,
    now,
    [
      new RoutineDay('day-1', '019ae8f9-5db0-7000-8000-000000000001', 'Empuje', 0, 1, [
        new RoutineDayExercise('ex-1', 'day-1', exerciseId, 0, 4, 6, 8, 120, null),
      ]),
    ],
  );

  const createDeps = () => {
    const routineRepo: IRoutineRepository = {
      findById: vi.fn(),
      findVisibleForUser: vi.fn(),
      findActiveByUserId: vi.fn(),
      create: vi.fn().mockResolvedValue(ownRoutine),
      update: vi.fn().mockResolvedValue(ownRoutine),
      deactivateAllForUser: vi.fn().mockResolvedValue(undefined),
      setActive: vi
        .fn()
        .mockResolvedValue(
          new Routine(
            ownRoutine.id,
            userId,
            null,
            ownRoutine.name,
            null,
            false,
            true,
            null,
            now,
            now,
            ownRoutine.days,
          ),
        ),
      archive: vi.fn(),
    };
    const exerciseLookup: IExerciseLookupContract = {
      findVisibleByIds: vi.fn().mockResolvedValue([
        {
          id: exerciseId,
          userId: null,
          name: 'Press de banca',
          primaryMuscleGroup: 'PECHO',
          exerciseType: 'COMPUESTO',
          equipment: 'BARRA',
          archivedAt: null,
        },
      ]),
    };
    const unitOfWork: IUnitOfWork = {
      execute: vi.fn().mockImplementation(async (work) => work()),
    };

    return { routineRepo, exerciseLookup, unitOfWork };
  };

  it('CreateRoutineUseCase valida ejercicios vía contrato cross-módulo y crea en IUnitOfWork', async () => {
    const { routineRepo, exerciseLookup, unitOfWork } = createDeps();
    const useCase = new CreateRoutineUseCase(routineRepo, exerciseLookup, unitOfWork);

    vi.mocked(exerciseLookup.findVisibleByIds).mockResolvedValueOnce([]);
    await expect(
      useCase.execute(userId, {
        name: 'Rutina inválida',
        setActive: false,
        days: [
          {
            name: 'Día 1',
            orderIndex: 0,
            exercises: [
              {
                exerciseId,
                orderIndex: 0,
                targetSets: 3,
                targetRepsMin: 8,
                targetRepsMax: 12,
                restSeconds: 90,
              },
            ],
          },
        ],
      }),
    ).rejects.toThrow(RoutineExerciseNotFoundError);

    const created = await useCase.execute(userId, {
      name: 'Mi PPL',
      setActive: true,
      days: [
        {
          name: 'Empuje',
          orderIndex: 0,
          scheduledWeekday: 1,
          exercises: [
            {
              exerciseId,
              orderIndex: 0,
              targetSets: 4,
              targetRepsMin: 6,
              targetRepsMax: 8,
              restSeconds: 120,
            },
          ],
        },
      ],
    });
    expect(created.id).toBe(ownRoutine.id);
    expect(created.days[0]?.scheduledWeekday).toBe(1);
    expect(routineRepo.deactivateAllForUser).toHaveBeenCalledTimes(1);
    expect(unitOfWork.execute).toHaveBeenCalledTimes(1);
  });

  it('CloneRoutineTemplateUseCase clona una plantilla sin modificarla', async () => {
    const { routineRepo, unitOfWork } = createDeps();
    vi.mocked(routineRepo.findById).mockResolvedValueOnce(templateRoutine);

    const useCase = new CloneRoutineTemplateUseCase(routineRepo, unitOfWork);
    const cloned = await useCase.execute(userId, templateRoutine.id, { setActive: true });

    expect(cloned.isTemplate).toBe(false);
    expect(routineRepo.deactivateAllForUser).toHaveBeenCalledTimes(1);
    expect(routineRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        name: 'Push / Pull / Legs (Personal)',
        isActive: true,
      }),
    );
  });

  it('UpdateRoutineUseCase y ActivateRoutineUseCase bloquean plantillas y rutinas archivadas', async () => {
    const { routineRepo, exerciseLookup, unitOfWork } = createDeps();
    const updateUseCase = new UpdateRoutineUseCase(routineRepo, exerciseLookup, unitOfWork);
    const activateUseCase = new ActivateRoutineUseCase(routineRepo, unitOfWork);

    vi.mocked(routineRepo.findById).mockResolvedValueOnce(templateRoutine);
    await expect(
      updateUseCase.execute(userId, templateRoutine.id, { name: 'Hack' }),
    ).rejects.toThrow(RoutineForbiddenError);

    vi.mocked(routineRepo.findById).mockResolvedValueOnce(null);
    await expect(activateUseCase.execute(userId, 'missing')).rejects.toThrow(RoutineNotFoundError);

    vi.mocked(routineRepo.findById).mockResolvedValueOnce(templateRoutine);
    await expect(activateUseCase.execute(userId, templateRoutine.id)).rejects.toThrow(
      RoutineForbiddenError,
    );

    const archived = new Routine(
      ownRoutine.id,
      userId,
      null,
      ownRoutine.name,
      null,
      false,
      false,
      now,
      now,
      now,
      ownRoutine.days,
    );
    vi.mocked(routineRepo.findById).mockResolvedValueOnce(archived);
    await expect(activateUseCase.execute(userId, archived.id)).rejects.toThrow(
      RoutineAlreadyArchivedError,
    );

    vi.mocked(routineRepo.findById).mockResolvedValueOnce(ownRoutine);
    const active = await activateUseCase.execute(userId, ownRoutine.id);
    expect(active.isActive).toBe(true);
    expect(routineRepo.deactivateAllForUser).toHaveBeenCalledTimes(1);
  });
});

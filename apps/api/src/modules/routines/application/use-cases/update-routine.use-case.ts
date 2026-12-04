import { Inject, Injectable } from '@nestjs/common';
import type { RoutineDto, UpdateRoutineRequest } from '@forja/domain';
import {
  EXERCISE_LOOKUP_CONTRACT,
  type IExerciseLookupContract,
} from '../../../../common/contracts/exercise-lookup.contract';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  RoutineAlreadyArchivedError,
  RoutineExerciseNotFoundError,
  RoutineForbiddenError,
  RoutineNotFoundError,
} from '../../domain/exceptions/routine.errors';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { collectExerciseIds, mapRoutineDaysInput, toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class UpdateRoutineUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
    @Inject(EXERCISE_LOOKUP_CONTRACT)
    private readonly exerciseLookup: IExerciseLookupContract,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    actorUserId: string,
    routineId: string,
    input: UpdateRoutineRequest,
  ): Promise<RoutineDto> {
    const existing = await this.routineRepository.findById(routineId);
    if (!existing) {
      throw new RoutineNotFoundError(routineId);
    }

    if (!existing.canBeEditedBy(actorUserId)) {
      throw new RoutineForbiddenError();
    }

    if (existing.isArchived()) {
      throw new RoutineAlreadyArchivedError();
    }

    if (input.days) {
      const exerciseIds = collectExerciseIds(input.days);
      const foundExercises = await this.exerciseLookup.findVisibleByIds(actorUserId, exerciseIds);
      const foundIds = new Set(foundExercises.map((item) => item.id));
      const missingIds = exerciseIds.filter((id) => !foundIds.has(id));
      if (missingIds.length > 0) {
        throw new RoutineExerciseNotFoundError(missingIds);
      }
    }

    const updated = await this.unitOfWork.execute(() =>
      this.routineRepository.update(
        routineId,
        {
          name: input.name,
          description: input.description,
          days: input.days ? mapRoutineDaysInput(input.days) : undefined,
        },
        new Date(),
      ),
    );

    return toRoutineDto(updated);
  }
}

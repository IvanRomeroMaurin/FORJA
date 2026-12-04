import { Inject, Injectable } from '@nestjs/common';
import { type CreateRoutineRequest, type RoutineDto, generateUuidV7 } from '@forja/domain';
import {
  EXERCISE_LOOKUP_CONTRACT,
  type IExerciseLookupContract,
} from '../../../../common/contracts/exercise-lookup.contract';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  RoutineExerciseNotFoundError,
  RoutineForbiddenError,
} from '../../domain/exceptions/routine.errors';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { collectExerciseIds, mapRoutineDaysInput, toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class CreateRoutineUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
    @Inject(EXERCISE_LOOKUP_CONTRACT)
    private readonly exerciseLookup: IExerciseLookupContract,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(actorUserId: string, input: CreateRoutineRequest): Promise<RoutineDto> {
    if (input.id) {
      const existing = await this.routineRepository.findById(input.id);
      if (existing) {
        if (!existing.canBeEditedBy(actorUserId)) {
          throw new RoutineForbiddenError();
        }
        return toRoutineDto(existing);
      }
    }

    const exerciseIds = collectExerciseIds(input.days);
    const foundExercises = await this.exerciseLookup.findVisibleByIds(actorUserId, exerciseIds);
    const foundIds = new Set(foundExercises.map((item) => item.id));
    const missingIds = exerciseIds.filter((id) => !foundIds.has(id));
    if (missingIds.length > 0) {
      throw new RoutineExerciseNotFoundError(missingIds);
    }

    const now = new Date();
    const created = await this.unitOfWork.execute(async () => {
      if (input.setActive) {
        await this.routineRepository.deactivateAllForUser(actorUserId, now);
      }

      return this.routineRepository.create({
        id: input.id ?? generateUuidV7(),
        userId: actorUserId,
        name: input.name,
        description: input.description ?? null,
        isActive: input.setActive,
        days: mapRoutineDaysInput(input.days),
      });
    });

    return toRoutineDto(created);
  }
}

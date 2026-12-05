import { Inject, Injectable } from '@nestjs/common';
import { type CloneRoutineRequest, type RoutineDto, generateUuidV7 } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  RoutineForbiddenError,
  RoutineNotFoundError,
} from '../../domain/exceptions/routine.errors';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class CloneRoutineTemplateUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    actorUserId: string,
    sourceRoutineId: string,
    input: CloneRoutineRequest,
  ): Promise<RoutineDto> {
    if (input.id) {
      const existingClone = await this.routineRepository.findById(input.id);
      if (existingClone) {
        if (!existingClone.canBeEditedBy(actorUserId)) {
          throw new RoutineForbiddenError();
        }
        return toRoutineDto(existingClone);
      }
    }

    const source = await this.routineRepository.findById(sourceRoutineId);
    if (!source || !source.isVisibleTo(actorUserId)) {
      throw new RoutineNotFoundError(sourceRoutineId);
    }

    const now = new Date();
    const cloned = await this.unitOfWork.execute(async () => {
      if (input.setActive) {
        await this.routineRepository.deactivateAllForUser(actorUserId, now);
      }

      return this.routineRepository.create({
        id: input.id ?? generateUuidV7(),
        userId: actorUserId,
        name: input.name ?? `${source.name} (Personal)`,
        description: source.description,
        isActive: input.setActive,
        days: source.days.map((day) => ({
          id: generateUuidV7(),
          name: day.name,
          orderIndex: day.orderIndex,
          scheduledWeekday: day.scheduledWeekday,
          exercises: day.exercises.map((exercise) => ({
            id: generateUuidV7(),
            exerciseId: exercise.exerciseId,
            orderIndex: exercise.orderIndex,
            targetSets: exercise.targetSets,
            targetRepsMin: exercise.targetRepsMin,
            targetRepsMax: exercise.targetRepsMax,
            restSeconds: exercise.restSeconds,
            notes: exercise.notes,
          })),
        })),
      });
    });

    return toRoutineDto(cloned);
  }
}

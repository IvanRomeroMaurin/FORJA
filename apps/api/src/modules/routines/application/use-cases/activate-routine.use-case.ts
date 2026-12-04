import { Inject, Injectable } from '@nestjs/common';
import type { RoutineDto } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  RoutineAlreadyArchivedError,
  RoutineForbiddenError,
  RoutineNotFoundError,
} from '../../domain/exceptions/routine.errors';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class ActivateRoutineUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(actorUserId: string, routineId: string): Promise<RoutineDto> {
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

    const now = new Date();
    const activated = await this.unitOfWork.execute(async () => {
      await this.routineRepository.deactivateAllForUser(actorUserId, now);
      return this.routineRepository.setActive(routineId, now);
    });

    return toRoutineDto(activated);
  }
}

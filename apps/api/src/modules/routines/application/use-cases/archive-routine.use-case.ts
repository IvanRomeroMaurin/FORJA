import { Inject, Injectable } from '@nestjs/common';
import type { RoutineDto } from '@forja/domain';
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
export class ArchiveRoutineUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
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

    const archived = await this.routineRepository.archive(routineId, new Date());
    return toRoutineDto(archived);
  }
}

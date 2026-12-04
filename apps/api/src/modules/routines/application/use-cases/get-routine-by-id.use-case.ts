import { Inject, Injectable } from '@nestjs/common';
import type { RoutineDto } from '@forja/domain';
import { RoutineNotFoundError } from '../../domain/exceptions/routine.errors';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class GetRoutineByIdUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
  ) {}

  async execute(actorUserId: string, routineId: string): Promise<RoutineDto> {
    const routine = await this.routineRepository.findById(routineId);
    if (!routine || !routine.isVisibleTo(actorUserId)) {
      throw new RoutineNotFoundError(routineId);
    }

    return toRoutineDto(routine);
  }
}

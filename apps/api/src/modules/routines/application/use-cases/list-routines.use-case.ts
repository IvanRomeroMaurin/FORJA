import { Inject, Injectable } from '@nestjs/common';
import type { RoutinesListResponse } from '@forja/domain';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';
import { toRoutineDto } from '../dto/routine.presenter';

@Injectable()
export class ListRoutinesUseCase {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
  ) {}

  async execute(actorUserId: string): Promise<RoutinesListResponse> {
    const visible = await this.routineRepository.findVisibleForUser(actorUserId);
    const activeAndTemplates = visible.filter((routine) => !routine.isArchived());
    return {
      items: activeAndTemplates.map(toRoutineDto),
    };
  }
}

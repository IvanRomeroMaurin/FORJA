import { Inject, Injectable } from '@nestjs/common';
import type {
  ActiveRoutineSummary,
  IRoutineReaderContract,
} from '../../../../common/contracts/routine-reader.contract';
import {
  type IRoutineRepository,
  ROUTINE_REPOSITORY,
} from '../../domain/ports/routine-repository.port';

@Injectable()
export class ReadRoutineContractUseCase implements IRoutineReaderContract {
  constructor(
    @Inject(ROUTINE_REPOSITORY)
    private readonly routineRepository: IRoutineRepository,
  ) {}

  async findActiveByUserId(userId: string): Promise<ActiveRoutineSummary | null> {
    const active = await this.routineRepository.findActiveByUserId(userId);
    if (!active) {
      return null;
    }

    return {
      id: active.id,
      name: active.name,
      days: active.days.map((day) => ({
        id: day.id,
        name: day.name,
        orderIndex: day.orderIndex,
        exercises: day.exercises.map((exercise) => ({
          id: exercise.id,
          exerciseId: exercise.exerciseId,
          orderIndex: exercise.orderIndex,
          targetSets: exercise.targetSets,
          targetRepsMin: exercise.targetRepsMin,
          targetRepsMax: exercise.targetRepsMax,
          restSeconds: exercise.restSeconds,
        })),
      })),
    };
  }
}

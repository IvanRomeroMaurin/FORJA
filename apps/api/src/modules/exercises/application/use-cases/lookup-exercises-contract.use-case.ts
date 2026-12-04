import { Inject, Injectable } from '@nestjs/common';
import type {
  ExerciseSummary,
  IExerciseLookupContract,
} from '../../../../common/contracts/exercise-lookup.contract';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';

@Injectable()
export class LookupExercisesContractUseCase implements IExerciseLookupContract {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  async findVisibleByIds(
    actorUserId: string,
    exerciseIds: readonly string[],
  ): Promise<ExerciseSummary[]> {
    if (exerciseIds.length === 0) {
      return [];
    }

    const uniqueIds = [...new Set(exerciseIds)];
    const found = await this.exerciseRepository.findVisibleByIds(actorUserId, uniqueIds);

    return found.map((exercise) => ({
      id: exercise.id,
      userId: exercise.userId,
      name: exercise.name,
      primaryMuscleGroup: exercise.primaryMuscleGroup,
      exerciseType: exercise.exerciseType,
      equipment: exercise.equipment,
      archivedAt: exercise.archivedAt,
    }));
  }
}

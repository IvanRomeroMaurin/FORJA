import { Inject, Injectable } from '@nestjs/common';
import {
  type ExercisesListResponse,
  type ListExercisesQuery,
  filterExercises,
} from '@forja/domain';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';
import { toExerciseDto } from '../dto/exercise.presenter';

@Injectable()
export class ListExercisesUseCase {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  async execute(actorUserId: string, query: ListExercisesQuery): Promise<ExercisesListResponse> {
    const visible = await this.exerciseRepository.findVisibleForUser(actorUserId);
    const filtered = filterExercises(visible, {
      search: query.search,
      muscleGroup: query.muscleGroup,
      exerciseType: query.exerciseType,
      equipment: query.equipment,
      includeArchived: query.includeArchived,
    });

    return {
      items: filtered.map(toExerciseDto),
    };
  }
}

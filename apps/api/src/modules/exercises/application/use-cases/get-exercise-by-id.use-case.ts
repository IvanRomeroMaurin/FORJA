import { Inject, Injectable } from '@nestjs/common';
import type { ExerciseDto } from '@forja/domain';
import { ExerciseNotFoundError } from '../../domain/exceptions/exercise.errors';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';
import { toExerciseDto } from '../dto/exercise.presenter';

@Injectable()
export class GetExerciseByIdUseCase {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  async execute(actorUserId: string, exerciseId: string): Promise<ExerciseDto> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise || !exercise.isVisibleTo(actorUserId)) {
      throw new ExerciseNotFoundError(exerciseId);
    }

    return toExerciseDto(exercise);
  }
}

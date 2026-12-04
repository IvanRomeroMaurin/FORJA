import { Inject, Injectable } from '@nestjs/common';
import type { ExerciseDto } from '@forja/domain';
import {
  ExerciseAlreadyArchivedError,
  ExerciseForbiddenError,
  ExerciseNotFoundError,
} from '../../domain/exceptions/exercise.errors';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';
import { toExerciseDto } from '../dto/exercise.presenter';

@Injectable()
export class ArchiveCustomExerciseUseCase {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  async execute(actorUserId: string, exerciseId: string): Promise<ExerciseDto> {
    const existing = await this.exerciseRepository.findById(exerciseId);
    if (!existing) {
      throw new ExerciseNotFoundError(exerciseId);
    }

    if (!existing.canBeEditedBy(actorUserId)) {
      throw new ExerciseForbiddenError();
    }

    if (existing.isArchived()) {
      throw new ExerciseAlreadyArchivedError();
    }

    const archived = await this.exerciseRepository.archiveCustom(exerciseId, new Date());
    return toExerciseDto(archived);
  }
}

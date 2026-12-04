import { Inject, Injectable } from '@nestjs/common';
import type { ExerciseDto, UpdateCustomExerciseRequest } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import {
  ExerciseAlreadyArchivedError,
  ExerciseForbiddenError,
  ExerciseNotFoundError,
  InvalidSecondaryMusclesError,
} from '../../domain/exceptions/exercise.errors';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';
import { toExerciseDto } from '../dto/exercise.presenter';

@Injectable()
export class UpdateCustomExerciseUseCase {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    actorUserId: string,
    exerciseId: string,
    input: UpdateCustomExerciseRequest,
  ): Promise<ExerciseDto> {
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

    const nextPrimary = input.primaryMuscleGroup ?? existing.primaryMuscleGroup;
    const nextSecondaries = input.secondaryMuscleGroups ?? existing.secondaryMuscleGroups;
    if (nextSecondaries.includes(nextPrimary)) {
      throw new InvalidSecondaryMusclesError();
    }

    const updated = await this.unitOfWork.execute(() =>
      this.exerciseRepository.updateCustom(exerciseId, input, new Date()),
    );

    return toExerciseDto(updated);
  }
}

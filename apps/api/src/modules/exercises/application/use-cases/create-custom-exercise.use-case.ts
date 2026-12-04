import { Inject, Injectable } from '@nestjs/common';
import { type CreateCustomExerciseRequest, type ExerciseDto, generateUuidV7 } from '@forja/domain';
import { type IUnitOfWork, UNIT_OF_WORK } from '../../../../common/contracts/unit-of-work.contract';
import { ExerciseForbiddenError } from '../../domain/exceptions/exercise.errors';
import {
  EXERCISE_REPOSITORY,
  type IExerciseRepository,
} from '../../domain/ports/exercise-repository.port';
import { toExerciseDto } from '../dto/exercise.presenter';

@Injectable()
export class CreateCustomExerciseUseCase {
  constructor(
    @Inject(EXERCISE_REPOSITORY)
    private readonly exerciseRepository: IExerciseRepository,
    @Inject(UNIT_OF_WORK)
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(actorUserId: string, input: CreateCustomExerciseRequest): Promise<ExerciseDto> {
    if (input.id) {
      const existing = await this.exerciseRepository.findById(input.id);
      if (existing) {
        if (!existing.canBeEditedBy(actorUserId)) {
          throw new ExerciseForbiddenError();
        }
        // Idempotencia offline-first: reintentos con el mismo UUID devuelven el ejercicio existente.
        return toExerciseDto(existing);
      }
    }

    const created = await this.unitOfWork.execute(() =>
      this.exerciseRepository.createCustom({
        id: input.id ?? generateUuidV7(),
        userId: actorUserId,
        name: input.name,
        primaryMuscleGroup: input.primaryMuscleGroup,
        secondaryMuscleGroups: input.secondaryMuscleGroups,
        exerciseType: input.exerciseType,
        equipment: input.equipment,
        description: input.description ?? null,
      }),
    );

    return toExerciseDto(created);
  }
}

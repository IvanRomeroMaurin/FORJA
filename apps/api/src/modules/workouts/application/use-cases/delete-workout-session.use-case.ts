import { Inject, Injectable } from '@nestjs/common';
import { UNIT_OF_WORK, type IUnitOfWork } from '../../../../common/contracts/unit-of-work.contract';
import {
  WorkoutSessionForbiddenError,
  WorkoutSessionNotFoundError,
} from '../../domain/exceptions/workout.errors';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { recalculatePersonalRecordsForExercises } from '../helpers/recalculate-personal-records.helper';

@Injectable()
export class DeleteWorkoutSessionUseCase {
  constructor(
    @Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(userId: string, sessionId: string): Promise<void> {
    const existing = await this.workoutRepo.findById(sessionId);
    if (!existing) {
      throw new WorkoutSessionNotFoundError(sessionId);
    }
    if (existing.userId !== userId) {
      throw new WorkoutSessionForbiddenError();
    }

    const affectedExerciseIds = Array.from(
      new Set(existing.exercises.map((item) => item.exerciseId)),
    );

    await this.unitOfWork.execute(async () => {
      await this.workoutRepo.deleteById(sessionId);
      await recalculatePersonalRecordsForExercises(this.workoutRepo, userId, affectedExerciseIds);
    });
  }
}

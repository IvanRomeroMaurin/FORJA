import { Inject, Injectable } from '@nestjs/common';
import type { WorkoutSessionDto } from '@forja/domain';
import {
  WorkoutSessionForbiddenError,
  WorkoutSessionNotFoundError,
} from '../../domain/exceptions/workout.errors';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toWorkoutSessionDto } from '../dto/workout.presenter';

@Injectable()
export class GetWorkoutSessionUseCase {
  constructor(@Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository) {}

  async execute(userId: string, sessionId: string): Promise<WorkoutSessionDto> {
    const session = await this.workoutRepo.findById(sessionId);
    if (!session) {
      throw new WorkoutSessionNotFoundError(sessionId);
    }
    if (session.userId !== userId) {
      throw new WorkoutSessionForbiddenError();
    }
    return toWorkoutSessionDto(session);
  }
}

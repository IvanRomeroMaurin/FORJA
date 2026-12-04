import { Inject, Injectable } from '@nestjs/common';
import type { ListWorkoutsQuery, WorkoutSessionDto } from '@forja/domain';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toWorkoutSessionDto } from '../dto/workout.presenter';

@Injectable()
export class ListWorkoutSessionsUseCase {
  constructor(@Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository) {}

  async execute(userId: string, query: ListWorkoutsQuery): Promise<WorkoutSessionDto[]> {
    const sessions = await this.workoutRepo.listByUser(userId, query.limit, query.offset);
    return sessions.map(toWorkoutSessionDto);
  }
}

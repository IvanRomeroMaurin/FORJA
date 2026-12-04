import { Inject, Injectable } from '@nestjs/common';
import type { ExerciseLastPerformanceDto } from '@forja/domain';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toExerciseLastPerformanceDto } from '../dto/workout.presenter';

@Injectable()
export class GetExerciseLastPerformanceUseCase {
  constructor(@Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository) {}

  async execute(userId: string, exerciseId: string): Promise<ExerciseLastPerformanceDto | null> {
    const last = await this.workoutRepo.findLastPerformanceForExercise(userId, exerciseId);
    return last ? toExerciseLastPerformanceDto(last) : null;
  }
}

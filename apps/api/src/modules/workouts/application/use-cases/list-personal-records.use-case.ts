import { Inject, Injectable } from '@nestjs/common';
import type { PersonalRecordDto } from '@forja/domain';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toPersonalRecordDto } from '../dto/workout.presenter';

@Injectable()
export class ListPersonalRecordsUseCase {
  constructor(@Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository) {}

  async execute(userId: string): Promise<PersonalRecordDto[]> {
    const records = await this.workoutRepo.listPersonalRecordsByUser(userId);
    return records.map(toPersonalRecordDto);
  }
}

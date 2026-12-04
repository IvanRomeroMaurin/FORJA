import { Inject, Injectable } from '@nestjs/common';
import type { UpdatePreferencesRequest, UserPreferencesResponse } from '@forja/domain';
import { UserPreferencesNotFoundError } from '../../domain/exceptions/profile.errors';
import {
  type IUserPreferencesRepository,
  USER_PREFERENCES_REPOSITORY,
} from '../../domain/ports/user-preferences-repository.port';

@Injectable()
export class UpdatePreferencesUseCase {
  constructor(
    @Inject(USER_PREFERENCES_REPOSITORY)
    private readonly preferencesRepository: IUserPreferencesRepository,
  ) {}

  async execute(
    actorUserId: string,
    input: UpdatePreferencesRequest,
  ): Promise<UserPreferencesResponse> {
    const existing = await this.preferencesRepository.findByUserId(actorUserId);
    if (!existing) {
      throw new UserPreferencesNotFoundError();
    }

    const updated = await this.preferencesRepository.update(actorUserId, input, new Date());

    return {
      userId: updated.userId,
      weightUnit: updated.weightUnit,
      distanceUnit: updated.distanceUnit,
      dailyStepGoal: updated.dailyStepGoal,
      weeklyWorkoutDaysGoal: updated.weeklyWorkoutDaysGoal,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}

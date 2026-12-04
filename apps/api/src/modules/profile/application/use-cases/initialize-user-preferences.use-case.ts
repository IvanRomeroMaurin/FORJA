import { Inject, Injectable } from '@nestjs/common';
import type { IUserPreferencesInitializerContract } from '../../../../common/contracts/user-preferences-initializer.contract';
import { DEFAULT_USER_PREFERENCES } from '../../domain/entities/profile.defaults';
import {
  type IUserPreferencesRepository,
  USER_PREFERENCES_REPOSITORY,
} from '../../domain/ports/user-preferences-repository.port';

@Injectable()
export class InitializeUserPreferencesUseCase implements IUserPreferencesInitializerContract {
  constructor(
    @Inject(USER_PREFERENCES_REPOSITORY)
    private readonly preferencesRepository: IUserPreferencesRepository,
  ) {}

  async initializeForUser(userId: string): Promise<void> {
    await this.preferencesRepository.create({
      userId,
      ...DEFAULT_USER_PREFERENCES,
    });
  }
}

import { Module } from '@nestjs/common';
import { USER_PREFERENCES_INITIALIZER_CONTRACT } from '../../common/contracts/user-preferences-initializer.contract';
import { USER_PROFILE_READER_CONTRACT } from '../../common/contracts/user-profile-reader.contract';
import { CompleteOnboardingUseCase } from './application/use-cases/complete-onboarding.use-case';
import { DeleteBodyWeightLogUseCase } from './application/use-cases/delete-body-weight-log.use-case';
import { GetProfileUseCase } from './application/use-cases/get-profile.use-case';
import { InitializeUserPreferencesUseCase } from './application/use-cases/initialize-user-preferences.use-case';
import { ListBodyWeightLogsUseCase } from './application/use-cases/list-body-weight-logs.use-case';
import { LogBodyWeightUseCase } from './application/use-cases/log-body-weight.use-case';
import { ReadUserProfileContractUseCase } from './application/use-cases/read-user-profile-contract.use-case';
import { UpdatePreferencesUseCase } from './application/use-cases/update-preferences.use-case';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case';
import { BODY_WEIGHT_LOG_REPOSITORY } from './domain/ports/body-weight-log-repository.port';
import { USER_PREFERENCES_REPOSITORY } from './domain/ports/user-preferences-repository.port';
import { USER_PROFILE_REPOSITORY } from './domain/ports/user-profile-repository.port';
import { DrizzleBodyWeightLogRepository } from './infrastructure/persistence/drizzle-body-weight-log.repository';
import { DrizzleUserPreferencesRepository } from './infrastructure/persistence/drizzle-user-preferences.repository';
import { DrizzleUserProfileRepository } from './infrastructure/persistence/drizzle-user-profile.repository';
import { ProfileController } from './presentation/controllers/profile.controller';

@Module({
  controllers: [ProfileController],
  providers: [
    InitializeUserPreferencesUseCase,
    ReadUserProfileContractUseCase,
    GetProfileUseCase,
    CompleteOnboardingUseCase,
    UpdateProfileUseCase,
    LogBodyWeightUseCase,
    ListBodyWeightLogsUseCase,
    DeleteBodyWeightLogUseCase,
    UpdatePreferencesUseCase,
    {
      provide: USER_PROFILE_REPOSITORY,
      useClass: DrizzleUserProfileRepository,
    },
    {
      provide: BODY_WEIGHT_LOG_REPOSITORY,
      useClass: DrizzleBodyWeightLogRepository,
    },
    {
      provide: USER_PREFERENCES_REPOSITORY,
      useClass: DrizzleUserPreferencesRepository,
    },
    {
      provide: USER_PREFERENCES_INITIALIZER_CONTRACT,
      useExisting: InitializeUserPreferencesUseCase,
    },
    {
      provide: USER_PROFILE_READER_CONTRACT,
      useExisting: ReadUserProfileContractUseCase,
    },
  ],
  exports: [USER_PREFERENCES_INITIALIZER_CONTRACT, USER_PROFILE_READER_CONTRACT],
})
export class ProfileModule {}

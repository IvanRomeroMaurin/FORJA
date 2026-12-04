import { Module } from '@nestjs/common';
import { ProfileModule } from '../profile/profile.module';
import { DeleteCardioSessionUseCase } from './application/use-cases/delete-cardio-session.use-case';
import { GetCardioSessionUseCase } from './application/use-cases/get-cardio-session.use-case';
import { ListCardioSessionsUseCase } from './application/use-cases/list-cardio-sessions.use-case';
import { ListDailyStepsUseCase } from './application/use-cases/list-daily-steps.use-case';
import { SaveCardioSessionUseCase } from './application/use-cases/save-cardio-session.use-case';
import { UpdateCardioSessionUseCase } from './application/use-cases/update-cardio-session.use-case';
import { UpsertDailyStepsUseCase } from './application/use-cases/upsert-daily-steps.use-case';
import { CARDIO_REPOSITORY } from './domain/ports/cardio-repository.port';
import { STEP_LOG_REPOSITORY } from './domain/ports/step-log-repository.port';
import { DrizzleCardioRepository } from './infrastructure/persistence/drizzle-cardio.repository';
import { DrizzleStepLogRepository } from './infrastructure/persistence/drizzle-step-log.repository';
import { CardioController } from './presentation/controllers/cardio.controller';
import { StepsController } from './presentation/controllers/steps.controller';

@Module({
  imports: [ProfileModule],
  controllers: [CardioController, StepsController],
  providers: [
    SaveCardioSessionUseCase,
    ListCardioSessionsUseCase,
    GetCardioSessionUseCase,
    UpdateCardioSessionUseCase,
    DeleteCardioSessionUseCase,
    UpsertDailyStepsUseCase,
    ListDailyStepsUseCase,
    { provide: CARDIO_REPOSITORY, useClass: DrizzleCardioRepository },
    { provide: STEP_LOG_REPOSITORY, useClass: DrizzleStepLogRepository },
  ],
})
export class ActivityModule {}

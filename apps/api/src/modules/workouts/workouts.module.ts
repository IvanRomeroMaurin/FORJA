import { Module } from '@nestjs/common';
import { ExercisesModule } from '../exercises/exercises.module';
import { ProfileModule } from '../profile/profile.module';
import { DeleteWorkoutSessionUseCase } from './application/use-cases/delete-workout-session.use-case';
import { GetExerciseLastPerformanceUseCase } from './application/use-cases/get-exercise-last-performance.use-case';
import { GetWorkoutSessionUseCase } from './application/use-cases/get-workout-session.use-case';
import { ListPersonalRecordsUseCase } from './application/use-cases/list-personal-records.use-case';
import { ListWorkoutSessionsUseCase } from './application/use-cases/list-workout-sessions.use-case';
import { SaveWorkoutSessionUseCase } from './application/use-cases/save-workout-session.use-case';
import { UpdateWorkoutSessionUseCase } from './application/use-cases/update-workout-session.use-case';
import { WORKOUT_REPOSITORY } from './domain/ports/workout-repository.port';
import { DrizzleWorkoutRepository } from './infrastructure/persistence/drizzle-workout.repository';
import { WorkoutsController } from './presentation/controllers/workouts.controller';

@Module({
  imports: [ExercisesModule, ProfileModule],
  controllers: [WorkoutsController],
  providers: [
    SaveWorkoutSessionUseCase,
    ListWorkoutSessionsUseCase,
    GetWorkoutSessionUseCase,
    UpdateWorkoutSessionUseCase,
    DeleteWorkoutSessionUseCase,
    ListPersonalRecordsUseCase,
    GetExerciseLastPerformanceUseCase,
    {
      provide: WORKOUT_REPOSITORY,
      useClass: DrizzleWorkoutRepository,
    },
  ],
})
export class WorkoutsModule {}

import { Module } from '@nestjs/common';
import { EXERCISE_LOOKUP_CONTRACT } from '../../common/contracts/exercise-lookup.contract';
import { ArchiveCustomExerciseUseCase } from './application/use-cases/archive-custom-exercise.use-case';
import { CreateCustomExerciseUseCase } from './application/use-cases/create-custom-exercise.use-case';
import { GetExerciseByIdUseCase } from './application/use-cases/get-exercise-by-id.use-case';
import { ListExercisesUseCase } from './application/use-cases/list-exercises.use-case';
import { LookupExercisesContractUseCase } from './application/use-cases/lookup-exercises-contract.use-case';
import { UpdateCustomExerciseUseCase } from './application/use-cases/update-custom-exercise.use-case';
import { EXERCISE_REPOSITORY } from './domain/ports/exercise-repository.port';
import { DrizzleExerciseRepository } from './infrastructure/persistence/drizzle-exercise.repository';
import { ExercisesController } from './presentation/controllers/exercises.controller';

@Module({
  controllers: [ExercisesController],
  providers: [
    ListExercisesUseCase,
    GetExerciseByIdUseCase,
    CreateCustomExerciseUseCase,
    UpdateCustomExerciseUseCase,
    ArchiveCustomExerciseUseCase,
    LookupExercisesContractUseCase,
    {
      provide: EXERCISE_REPOSITORY,
      useClass: DrizzleExerciseRepository,
    },
    {
      provide: EXERCISE_LOOKUP_CONTRACT,
      useExisting: LookupExercisesContractUseCase,
    },
  ],
  exports: [EXERCISE_LOOKUP_CONTRACT],
})
export class ExercisesModule {}

import { Module } from '@nestjs/common';
import { ROUTINE_READER_CONTRACT } from '../../common/contracts/routine-reader.contract';
import { ExercisesModule } from '../exercises/exercises.module';
import { ActivateRoutineUseCase } from './application/use-cases/activate-routine.use-case';
import { ArchiveRoutineUseCase } from './application/use-cases/archive-routine.use-case';
import { CloneRoutineTemplateUseCase } from './application/use-cases/clone-routine-template.use-case';
import { CreateRoutineUseCase } from './application/use-cases/create-routine.use-case';
import { GetRoutineByIdUseCase } from './application/use-cases/get-routine-by-id.use-case';
import { ListRoutinesUseCase } from './application/use-cases/list-routines.use-case';
import { ReadRoutineContractUseCase } from './application/use-cases/read-routine-contract.use-case';
import { UpdateRoutineUseCase } from './application/use-cases/update-routine.use-case';
import { ROUTINE_REPOSITORY } from './domain/ports/routine-repository.port';
import { DrizzleRoutineRepository } from './infrastructure/persistence/drizzle-routine.repository';
import { RoutinesController } from './presentation/controllers/routines.controller';

@Module({
  imports: [ExercisesModule],
  controllers: [RoutinesController],
  providers: [
    ListRoutinesUseCase,
    GetRoutineByIdUseCase,
    CreateRoutineUseCase,
    UpdateRoutineUseCase,
    CloneRoutineTemplateUseCase,
    ActivateRoutineUseCase,
    ArchiveRoutineUseCase,
    ReadRoutineContractUseCase,
    {
      provide: ROUTINE_REPOSITORY,
      useClass: DrizzleRoutineRepository,
    },
    {
      provide: ROUTINE_READER_CONTRACT,
      useExisting: ReadRoutineContractUseCase,
    },
  ],
  exports: [ROUTINE_READER_CONTRACT],
})
export class RoutinesModule {}

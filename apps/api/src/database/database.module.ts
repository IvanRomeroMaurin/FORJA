import { Global, Module } from '@nestjs/common';
import { UNIT_OF_WORK } from '../common/contracts/unit-of-work.contract';
import { DatabaseService } from './database.service';
import { DrizzleUnitOfWork } from './drizzle-unit-of-work';

@Global()
@Module({
  providers: [
    DatabaseService,
    DrizzleUnitOfWork,
    {
      provide: UNIT_OF_WORK,
      useExisting: DrizzleUnitOfWork,
    },
  ],
  exports: [DatabaseService, UNIT_OF_WORK],
})
export class DatabaseModule {}

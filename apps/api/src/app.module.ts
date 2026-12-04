import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [EventEmitterModule.forRoot(), DatabaseModule, HealthModule],
})
export class AppModule {}

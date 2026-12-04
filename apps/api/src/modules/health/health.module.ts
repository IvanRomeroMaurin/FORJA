import { Module } from '@nestjs/common';
import { CheckHealthUseCase } from './application/use-cases/check-health.use-case';
import { HEALTH_DATABASE_PROBE_PORT } from './domain/ports/health-probes.port';
import { DrizzleHealthProbe } from './infrastructure/probes/drizzle-health.probe';
import { HealthController } from './presentation/controllers/health.controller';

@Module({
  controllers: [HealthController],
  providers: [
    CheckHealthUseCase,
    {
      provide: HEALTH_DATABASE_PROBE_PORT,
      useClass: DrizzleHealthProbe,
    },
  ],
})
export class HealthModule {}

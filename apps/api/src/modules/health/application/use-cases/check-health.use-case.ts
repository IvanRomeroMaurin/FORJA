import { Inject, Injectable } from '@nestjs/common';
import { type HealthResponse } from '@forja/domain';
import {
  HEALTH_DATABASE_PROBE_PORT,
  type IHealthDatabaseProbe,
} from '../../domain/ports/health-probes.port';

export interface HealthCheckResult extends HealthResponse {
  healthy: boolean;
}

@Injectable()
export class CheckHealthUseCase {
  constructor(
    @Inject(HEALTH_DATABASE_PROBE_PORT)
    private readonly databaseProbe: IHealthDatabaseProbe,
  ) {}

  async execute(): Promise<HealthCheckResult> {
    const database = await this.databaseProbe.check();
    const healthy = database.status === 'up';

    return {
      healthy,
      status: healthy ? 'ok' : 'error',
      service: 'forja-api',
      timestamp: new Date().toISOString(),
      uptimeSec: Math.floor(process.uptime()),
      checks: {
        database,
      },
    };
  }
}

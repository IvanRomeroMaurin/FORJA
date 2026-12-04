import { Injectable } from '@nestjs/common';
import { type DatabaseProbeResult } from '@forja/domain';
import { sql } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { type IHealthDatabaseProbe } from '../../domain/ports/health-probes.port';

@Injectable()
export class DrizzleHealthProbe implements IHealthDatabaseProbe {
  constructor(private readonly database: DatabaseService) {}

  async check(): Promise<DatabaseProbeResult> {
    const start = Date.now();
    try {
      await this.database.db.execute(sql`SELECT 1`);
      return {
        status: 'up',
        latencyMs: Date.now() - start,
      };
    } catch (error: unknown) {
      return {
        status: 'down',
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : 'Database probe failed',
      };
    }
  }
}

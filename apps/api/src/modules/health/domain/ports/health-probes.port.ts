import { type DatabaseProbeResult } from '@forja/domain';

export interface IHealthDatabaseProbe {
  check(): Promise<DatabaseProbeResult>;
}

export const HEALTH_DATABASE_PROBE_PORT = Symbol('HEALTH_DATABASE_PROBE_PORT');

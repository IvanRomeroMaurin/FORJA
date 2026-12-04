import { describe, expect, it, vi } from 'vitest';
import { HealthResponseSchema } from '@forja/domain';
import { CheckHealthUseCase } from '@/modules/health/application/use-cases/check-health.use-case';
import type { IHealthDatabaseProbe } from '@/modules/health/domain/ports/health-probes.port';

describe('CheckHealthUseCase', () => {
  it('devuelve ok y healthy=true cuando la base de datos responde', async () => {
    const dbProbe: IHealthDatabaseProbe = {
      check: vi.fn().mockResolvedValue({ status: 'up', latencyMs: 4 }),
    };

    const useCase = new CheckHealthUseCase(dbProbe);
    const result = await useCase.execute();

    expect(result.healthy).toBe(true);
    expect(result.status).toBe('ok');
    expect(HealthResponseSchema.safeParse(result).success).toBe(true);
  });

  it('devuelve error y healthy=false cuando la base de datos está caída', async () => {
    const dbProbe: IHealthDatabaseProbe = {
      check: vi.fn().mockResolvedValue({
        status: 'down',
        latencyMs: 120,
        error: 'ECONNREFUSED',
      }),
    };

    const useCase = new CheckHealthUseCase(dbProbe);
    const result = await useCase.execute();

    expect(result.healthy).toBe(false);
    expect(result.status).toBe('error');
    expect(HealthResponseSchema.safeParse(result).success).toBe(true);
  });
});

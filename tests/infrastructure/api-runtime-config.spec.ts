import { describe, expect, it } from 'vitest';
import { loadApiEnv, resolveApiPort } from '@/config/env.schema';
import { buildPgPoolConfig } from '@/database/pg-pool.config';

const BASE_ENV: NodeJS.ProcessEnv = {
  DATABASE_URL: 'postgresql://forja_app:pass@localhost:5432/forja_dev',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('API runtime env & PostgreSQL pool config', () => {
  it('defaults host to 0.0.0.0 and prefers PORT over API_PORT for PaaS deployments', () => {
    const localEnv = loadApiEnv({ ...BASE_ENV, API_PORT: '3001' });
    expect(localEnv.API_HOST).toBe('0.0.0.0');
    expect(resolveApiPort(localEnv)).toBe(3001);

    const paasEnv = loadApiEnv({ ...BASE_ENV, API_PORT: '3001', PORT: '8080' });
    expect(resolveApiPort(paasEnv)).toBe(8080);
  });

  it('builds pg pool config cleanly for default, disable, require and no-verify SSL modes', () => {
    const url = 'postgresql://user:pass@db.example.com:5432/forja?sslmode=require';

    expect(buildPgPoolConfig(url, undefined)).toEqual({ connectionString: url });
    expect(buildPgPoolConfig(url, 'require')).toEqual({
      connectionString: url,
      ssl: { rejectUnauthorized: true },
    });
    expect(buildPgPoolConfig(url, 'no-verify')).toEqual({
      connectionString: 'postgresql://user:pass@db.example.com:5432/forja',
      ssl: { rejectUnauthorized: false },
    });
    expect(buildPgPoolConfig(url, 'disable')).toEqual({
      connectionString: 'postgresql://user:pass@db.example.com:5432/forja',
      ssl: false,
    });
  });
});

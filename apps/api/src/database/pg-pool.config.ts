import type { PoolConfig } from 'pg';
import { type DatabaseSslMode, DatabaseSslModeSchema } from '../config/env.schema';

function stripSslModeParam(connectionString: string): string {
  try {
    const parsed = new URL(connectionString);
    parsed.searchParams.delete('sslmode');
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

export function parseDatabaseSslMode(raw?: string): DatabaseSslMode | undefined {
  if (!raw || raw.trim() === '') {
    return undefined;
  }
  return DatabaseSslModeSchema.parse(raw.trim());
}

/**
 * Arma la configuración de `pg.Pool` permitiendo controlar SSL explícitamente en producción
 * (ej. Supabase pooler o Postgres gestionado) sin romper conexiones locales sin TLS.
 */
export function buildPgPoolConfig(
  connectionString: string,
  sslMode: DatabaseSslMode | undefined = parseDatabaseSslMode(process.env.DATABASE_SSL),
): PoolConfig {
  if (sslMode === 'disable') {
    return { connectionString: stripSslModeParam(connectionString), ssl: false };
  }
  if (sslMode === 'require') {
    return { connectionString, ssl: { rejectUnauthorized: true } };
  }
  if (sslMode === 'no-verify') {
    // pg-connection-string pisa el objeto `ssl` si `sslmode=require` sigue presente en la URL.
    return {
      connectionString: stripSslModeParam(connectionString),
      ssl: { rejectUnauthorized: false },
    };
  }
  return { connectionString };
}

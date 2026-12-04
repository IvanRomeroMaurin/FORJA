import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { loadApiEnv } from '../config/env.schema';
import { buildPgPoolConfig } from './pg-pool.config';
import * as schema from './schema';
import { type DrizzleDb, type DrizzleTx, transaccionEnCurso } from './transaccion-en-curso';

/**
 * Punto único de acceso a PostgreSQL vía Drizzle ORM.
 * Si existe una transacción abierta por `DrizzleUnitOfWork` en el flujo async
 * actual, `this.db` devuelve automáticamente esa transacción; si no, el cliente raíz.
 */
@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly pool: Pool;
  private readonly rootDb: DrizzleDb;

  constructor() {
    const env = loadApiEnv();
    this.pool = new Pool(buildPgPoolConfig(env.DATABASE_URL, env.DATABASE_SSL));
    this.rootDb = drizzle(this.pool, { schema });
  }

  get db(): DrizzleDb | DrizzleTx {
    return transaccionEnCurso.getStore()?.tx ?? this.rootDb;
  }

  get root(): DrizzleDb {
    return this.rootDb;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

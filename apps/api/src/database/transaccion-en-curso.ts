import { AsyncLocalStorage } from 'node:async_hooks';
import type { ExtractTablesWithRelations } from 'drizzle-orm';
import type { NodePgDatabase, NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgTransaction } from 'drizzle-orm/pg-core';
import type * as schema from './schema';

export type DrizzleDb = NodePgDatabase<typeof schema>;

export type DrizzleTx = PgTransaction<
  NodePgQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;

/** La transacción de una unidad de trabajo y las acciones diferidas hasta el commit. */
export interface TransaccionEnCurso {
  tx: DrizzleTx;
  onCommit: (() => void)[];
}

/**
 * Transacción abierta por `DrizzleUnitOfWork` en el flujo async actual.
 * `DatabaseService.db` la consulta en cada acceso: dentro de una unidad de
 * trabajo todos los repositorios escriben en la misma transacción sin saberlo.
 */
export const transaccionEnCurso = new AsyncLocalStorage<TransaccionEnCurso>();

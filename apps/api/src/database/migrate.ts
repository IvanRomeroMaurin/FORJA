import '../config/load-env';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { buildPgPoolConfig } from './pg-pool.config';

async function runMigrations(): Promise<void> {
  const migrationsFolder = resolve(__dirname, '../../drizzle');
  const journalPath = resolve(migrationsFolder, 'meta/_journal.json');

  if (!existsSync(journalPath)) {
    console.log('Sin migraciones Drizzle generadas todavía (drizzle/meta/_journal.json ausente).');
    return;
  }

  const connectionString = process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Definí DATABASE_MIGRATION_URL (o DATABASE_URL) antes de correr migraciones.');
  }

  const pool = new Pool(buildPgPoolConfig(connectionString));
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder });
    console.log('Migraciones aplicadas correctamente.');
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error('Error aplicando migraciones:', error);
  process.exit(1);
});

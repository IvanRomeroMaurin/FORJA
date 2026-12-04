import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';
import * as schema from './schema';

const expoSqliteDb = SQLite.openDatabaseSync('forja.db', {
  enableChangeListener: true,
});

// SQLite desactiva las claves foráneas (y ON DELETE CASCADE) por defecto en cada conexión.
expoSqliteDb.execSync('PRAGMA foreign_keys = ON;');

export const localDb = drizzle(expoSqliteDb, { schema });

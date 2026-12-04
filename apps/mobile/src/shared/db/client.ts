import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';
import * as schema from './schema';

const expoSqliteDb = SQLite.openDatabaseSync('forja.db', {
  enableChangeListener: true,
});

export const localDb = drizzle(expoSqliteDb, { schema });

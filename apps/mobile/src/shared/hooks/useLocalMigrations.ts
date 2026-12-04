import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '../../../drizzle/migrations';
import { localDb } from '../db/client';

export function useLocalMigrations() {
  return useMigrations(localDb, migrations);
}

import { asc, eq, sql } from 'drizzle-orm';
import type { EnqueueSyncInput, ISyncQueueStore, SyncQueueItem } from '../sync/sync-engine';
import { localDb } from './client';
import { syncQueue } from './schema';

export const sqliteSyncQueueStore: ISyncQueueStore = {
  async enqueue(item: EnqueueSyncInput): Promise<void> {
    await localDb.insert(syncQueue).values({
      id: item.id,
      entityType: item.entityType,
      entityId: item.entityId,
      operation: item.operation,
      payloadJson: item.payloadJson,
      status: 'PENDING',
      attempts: 0,
      lastError: null,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    });
  },

  async listPending(): Promise<SyncQueueItem[]> {
    const rows = await localDb.select().from(syncQueue).orderBy(asc(syncQueue.createdAt));

    return rows.map((row) => ({
      id: row.id,
      entityType: row.entityType,
      entityId: row.entityId,
      operation: row.operation,
      payloadJson: row.payloadJson,
      attempts: row.attempts,
      createdAt: row.createdAt,
    }));
  },

  async markCompleted(id: string): Promise<void> {
    await localDb.delete(syncQueue).where(eq(syncQueue.id, id));
  },

  async markFailed(id: string, errorMessage: string, updatedAt: string): Promise<void> {
    await localDb
      .update(syncQueue)
      .set({
        status: 'FAILED',
        attempts: sql`${syncQueue.attempts} + 1`,
        lastError: errorMessage,
        updatedAt,
      })
      .where(eq(syncQueue.id, id));
  },
};

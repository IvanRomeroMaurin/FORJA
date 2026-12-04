import { describe, expect, it, vi } from 'vitest';
import {
  type ISyncQueueStore,
  type SyncQueueItem,
  createSyncEngine,
} from '@mobile/shared/sync/sync-engine';

describe('mobile offline sync-engine', () => {
  it('procesa operaciones pendientes en orden FIFO y mantiene las fallidas para reintento', async () => {
    const items: SyncQueueItem[] = [
      {
        id: 'q-1',
        entityType: 'exercise',
        entityId: 'ex-1',
        operation: 'CREATE',
        payloadJson: '{"id":"ex-1"}',
        attempts: 0,
        createdAt: '2026-12-04T15:00:00.000Z',
      },
      {
        id: 'q-2',
        entityType: 'exercise',
        entityId: 'ex-2',
        operation: 'ARCHIVE',
        payloadJson: '{"id":"ex-2"}',
        attempts: 0,
        createdAt: '2026-12-04T15:01:00.000Z',
      },
    ];

    const store: ISyncQueueStore = {
      enqueue: vi.fn(),
      listPending: vi.fn().mockResolvedValue(items),
      markCompleted: vi.fn().mockResolvedValue(undefined),
      markFailed: vi.fn().mockResolvedValue(undefined),
    };

    const executedOrder: string[] = [];
    const engine = createSyncEngine(store, {
      'exercise:CREATE': async (item) => {
        executedOrder.push(item.id);
      },
      'exercise:ARCHIVE': async (item) => {
        executedOrder.push(item.id);
        throw new Error('Sin conexión');
      },
    });

    const summary = await engine.flush();

    expect(executedOrder).toEqual(['q-1', 'q-2']);
    expect(summary).toEqual({ processed: 2, succeeded: 1, failed: 1 });
    expect(store.markCompleted).toHaveBeenCalledWith('q-1');
    expect(store.markFailed).toHaveBeenCalledWith('q-2', 'Sin conexión', expect.any(String));
  });
});

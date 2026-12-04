export type SyncQueueOperation = 'CREATE' | 'UPDATE' | 'ARCHIVE' | 'DELETE';

export interface SyncQueueItem {
  id: string;
  entityType: string;
  entityId: string;
  operation: SyncQueueOperation;
  payloadJson: string;
  attempts: number;
  createdAt: string;
}

export interface EnqueueSyncInput {
  id: string;
  entityType: string;
  entityId: string;
  operation: SyncQueueOperation;
  payloadJson: string;
  createdAt: string;
}

export interface ISyncQueueStore {
  enqueue(item: EnqueueSyncInput): Promise<void>;
  listPending(): Promise<SyncQueueItem[]>;
  markCompleted(id: string): Promise<void>;
  markFailed(id: string, errorMessage: string, updatedAt: string): Promise<void>;
}

export type SyncOperationHandler = (item: SyncQueueItem) => Promise<void>;

export interface SyncRunSummary {
  processed: number;
  succeeded: number;
  failed: number;
}

/**
 * Motor genérico de sincronización offline-first (FIFO).
 * Procesa operaciones pendientes en orden de creación; si una operación falla
 * por red/servidor, incrementa sus intentos y persiste el error sin perder el registro.
 */
export function createSyncEngine(
  store: ISyncQueueStore,
  handlers: Record<string, SyncOperationHandler>,
) {
  let running: Promise<SyncRunSummary> | null = null;

  return {
    async flush(): Promise<SyncRunSummary> {
      if (running) {
        return running;
      }

      running = (async () => {
        const pending = await store.listPending();
        let succeeded = 0;
        let failed = 0;

        for (const item of pending) {
          const handlerKey = `${item.entityType}:${item.operation}`;
          const handler = handlers[handlerKey];

          if (!handler) {
            failed += 1;
            await store.markFailed(
              item.id,
              `Sin handler registrado para ${handlerKey}`,
              new Date().toISOString(),
            );
            continue;
          }

          try {
            await handler(item);
            await store.markCompleted(item.id);
            succeeded += 1;
          } catch (error) {
            failed += 1;
            const message = error instanceof Error ? error.message : 'Error de sincronización';
            await store.markFailed(item.id, message, new Date().toISOString());
          }
        }

        return {
          processed: pending.length,
          succeeded,
          failed,
        };
      })().finally(() => {
        running = null;
      });

      return running;
    },
  };
}

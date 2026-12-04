import {
  type CreateRoutineRequest,
  CreateRoutineRequestSchema,
  type RoutineDto,
  RoutineDtoSchema,
  type RoutinesListResponse,
  RoutinesListResponseSchema,
  type UpdateRoutineRequest,
  UpdateRoutineRequestSchema,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import { createSyncEngine } from '@/shared/sync/sync-engine';
import { markRoutineSyncedLocal, upsertRemoteRoutinesLocal } from './routines.local';

export const routinesRemote = {
  listAll(): Promise<RoutinesListResponse> {
    return apiClient.request('/routines', RoutinesListResponseSchema, { method: 'GET' });
  },

  create(input: CreateRoutineRequest): Promise<RoutineDto> {
    return apiClient.request('/routines', RoutineDtoSchema, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  update(routineId: string, input: UpdateRoutineRequest): Promise<RoutineDto> {
    return apiClient.request(`/routines/${routineId}`, RoutineDtoSchema, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  activate(routineId: string): Promise<RoutineDto> {
    return apiClient.request(`/routines/${routineId}/activate`, RoutineDtoSchema, {
      method: 'POST',
    });
  },

  archive(routineId: string): Promise<RoutineDto> {
    return apiClient.request(`/routines/${routineId}/archive`, RoutineDtoSchema, {
      method: 'POST',
    });
  },
};

const routinesSyncEngine = createSyncEngine(sqliteSyncQueueStore, {
  'routine:CREATE': async (item) => {
    const payload = CreateRoutineRequestSchema.parse(JSON.parse(item.payloadJson));
    await routinesRemote.create(payload);
    await markRoutineSyncedLocal(item.entityId);
  },
  'routine:UPDATE': async (item) => {
    const payload = JSON.parse(item.payloadJson) as {
      action?: string;
      body?: unknown;
    };
    if (payload.action === 'ACTIVATE') {
      await routinesRemote.activate(item.entityId);
      await markRoutineSyncedLocal(item.entityId);
    } else if (payload.action === 'EDIT' && payload.body) {
      const body = UpdateRoutineRequestSchema.parse(payload.body);
      await routinesRemote.update(item.entityId, body);
      await markRoutineSyncedLocal(item.entityId);
    }
  },
  'routine:ARCHIVE': async (item) => {
    await routinesRemote.archive(item.entityId);
    await markRoutineSyncedLocal(item.entityId);
  },
});

export async function syncRoutinesWithServer(): Promise<void> {
  await routinesSyncEngine.flush();
  const remote = await routinesRemote.listAll();
  await upsertRemoteRoutinesLocal(remote.items);
}

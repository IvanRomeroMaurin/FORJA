import {
  type CreateCustomExerciseRequest,
  CreateCustomExerciseRequestSchema,
  type ExerciseDto,
  ExerciseSchema,
  type ExercisesListResponse,
  ExercisesListResponseSchema,
  type UpdateCustomExerciseRequest,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import { createSyncEngine } from '@/shared/sync/sync-engine';
import { markExerciseSyncedLocal, upsertRemoteExercisesLocal } from './exercises.local';

export const exercisesRemote = {
  listAll(): Promise<ExercisesListResponse> {
    return apiClient.request('/exercises?includeArchived=true', ExercisesListResponseSchema, {
      method: 'GET',
    });
  },

  createCustom(input: CreateCustomExerciseRequest): Promise<ExerciseDto> {
    return apiClient.request('/exercises', ExerciseSchema, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCustom(exerciseId: string, input: UpdateCustomExerciseRequest): Promise<ExerciseDto> {
    return apiClient.request(`/exercises/${exerciseId}`, ExerciseSchema, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  archiveCustom(exerciseId: string): Promise<ExerciseDto> {
    return apiClient.request(`/exercises/${exerciseId}/archive`, ExerciseSchema, {
      method: 'POST',
    });
  },
};

const exercisesSyncEngine = createSyncEngine(sqliteSyncQueueStore, {
  'exercise:CREATE': async (item) => {
    const payload = CreateCustomExerciseRequestSchema.parse(JSON.parse(item.payloadJson));
    await exercisesRemote.createCustom(payload);
    await markExerciseSyncedLocal(item.entityId);
  },
  'exercise:ARCHIVE': async (item) => {
    await exercisesRemote.archiveCustom(item.entityId);
    await markExerciseSyncedLocal(item.entityId);
  },
});

export async function syncExercisesWithServer(): Promise<void> {
  await exercisesSyncEngine.flush();
  const remote = await exercisesRemote.listAll();
  await upsertRemoteExercisesLocal(remote.items);
}

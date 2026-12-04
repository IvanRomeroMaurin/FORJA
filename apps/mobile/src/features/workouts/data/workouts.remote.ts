import {
  type CreateWorkoutSessionInput,
  type CreateWorkoutSessionResponse,
  CreateWorkoutSessionResponseSchema,
  CreateWorkoutSessionSchema,
  type PersonalRecordDto,
  PersonalRecordsListSchema,
  type UpdateWorkoutSessionInput,
  UpdateWorkoutSessionSchema,
  type WorkoutSessionDto,
  WorkoutSessionDtoSchema,
  WorkoutSessionsListSchema,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import { createSyncEngine } from '@/shared/sync/sync-engine';
import { markWorkoutSyncedLocal } from './workouts.local';

export const workoutsRemote = {
  list(limit = 30, offset = 0): Promise<WorkoutSessionDto[]> {
    return apiClient.request(
      `/workouts?limit=${limit}&offset=${offset}`,
      WorkoutSessionsListSchema,
      {
        method: 'GET',
      },
    );
  },

  getById(id: string): Promise<WorkoutSessionDto> {
    return apiClient.request(`/workouts/${id}`, WorkoutSessionDtoSchema, { method: 'GET' });
  },

  create(payload: CreateWorkoutSessionInput): Promise<CreateWorkoutSessionResponse> {
    return apiClient.request('/workouts', CreateWorkoutSessionResponseSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: UpdateWorkoutSessionInput): Promise<WorkoutSessionDto> {
    return apiClient.request(`/workouts/${id}`, WorkoutSessionDtoSchema, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id: string): Promise<void> {
    return apiClient.requestVoid(`/workouts/${id}`, { method: 'DELETE' });
  },

  listPersonalRecords(): Promise<PersonalRecordDto[]> {
    return apiClient.request('/workouts/personal-records', PersonalRecordsListSchema, {
      method: 'GET',
    });
  },
};

const workoutsSyncEngine = createSyncEngine(sqliteSyncQueueStore, {
  'workout_session:CREATE': async (item) => {
    const payload = CreateWorkoutSessionSchema.parse(JSON.parse(item.payloadJson));
    await workoutsRemote.create(payload);
    await markWorkoutSyncedLocal(item.entityId);
  },
  'workout_session:UPDATE': async (item) => {
    const payload = UpdateWorkoutSessionSchema.parse(JSON.parse(item.payloadJson));
    await workoutsRemote.update(item.entityId, payload);
    await markWorkoutSyncedLocal(item.entityId);
  },
  'workout_session:DELETE': async (item) => {
    await workoutsRemote.remove(item.entityId);
  },
});

export async function syncPendingWorkouts(): Promise<void> {
  await workoutsSyncEngine.flush();
}

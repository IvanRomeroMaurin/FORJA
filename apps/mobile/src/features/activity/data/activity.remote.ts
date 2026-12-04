import {
  type CardioSessionDto,
  CardioSessionDtoSchema,
  CardioSessionsListSchema,
  type CreateCardioSessionInput,
  CreateCardioSessionSchema,
  type DailyStepLogDto,
  DailyStepLogDtoSchema,
  DailyStepLogsListSchema,
  type UpdateCardioSessionInput,
  UpdateCardioSessionSchema,
  type UpsertDailyStepsInput,
  UpsertDailyStepsSchema,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import { toLocalDateKey } from '@/shared/lib/format';
import { createSyncEngine } from '@/shared/sync/sync-engine';
import {
  applyServerCardioLocal,
  applyServerStepLogLocal,
  getStepLogLocal,
  upsertCardioFromServer,
  upsertStepsFromServer,
} from './activity.local';

export const activityRemote = {
  listCardio(limit = 30, offset = 0): Promise<CardioSessionDto[]> {
    return apiClient.request(`/cardio?limit=${limit}&offset=${offset}`, CardioSessionsListSchema, {
      method: 'GET',
    });
  },

  createCardio(payload: CreateCardioSessionInput): Promise<CardioSessionDto> {
    return apiClient.request('/cardio', CardioSessionDtoSchema, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCardio(id: string, payload: UpdateCardioSessionInput): Promise<CardioSessionDto> {
    return apiClient.request(`/cardio/${id}`, CardioSessionDtoSchema, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  removeCardio(id: string): Promise<void> {
    return apiClient.requestVoid(`/cardio/${id}`, { method: 'DELETE' });
  },

  upsertSteps(date: string, payload: UpsertDailyStepsInput): Promise<DailyStepLogDto> {
    return apiClient.request(`/steps/${date}`, DailyStepLogDtoSchema, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  listSteps(from: string, to: string): Promise<DailyStepLogDto[]> {
    return apiClient.request(`/steps?from=${from}&to=${to}`, DailyStepLogsListSchema, {
      method: 'GET',
    });
  },
};

const activitySyncEngine = createSyncEngine(sqliteSyncQueueStore, {
  'cardio_session:CREATE': async (item) => {
    const payload = CreateCardioSessionSchema.parse(JSON.parse(item.payloadJson));
    await applyServerCardioLocal(await activityRemote.createCardio(payload));
  },
  'cardio_session:UPDATE': async (item) => {
    const payload = UpdateCardioSessionSchema.parse(JSON.parse(item.payloadJson));
    await applyServerCardioLocal(await activityRemote.updateCardio(item.entityId, payload));
  },
  'cardio_session:DELETE': async (item) => {
    await activityRemote.removeCardio(item.entityId);
  },
  'daily_step_log:UPDATE': async (item) => {
    const raw = JSON.parse(item.payloadJson) as { date: string };
    const payload = UpsertDailyStepsSchema.parse(raw);
    const dto = await activityRemote.upsertSteps(raw.date, payload);
    const local = await getStepLogLocal(dto.userId, dto.date);
    // Si hay una edición más nueva del mismo día, su propio PUT en cola cerrará el ciclo.
    if (!local || local.steps === dto.steps) {
      await applyServerStepLogLocal(dto.userId, dto);
    }
  },
});

export async function syncPendingActivity(): Promise<void> {
  await activitySyncEngine.flush();
}

/** Sube lo pendiente y trae lo reciente del servidor; los errores de red los resuelve el llamador. */
export async function refreshActivityFromServer(userId: string, daysBack = 30): Promise<void> {
  await syncPendingActivity();
  const today = new Date();
  const from = new Date(today);
  from.setDate(today.getDate() - daysBack);
  const [cardio, steps] = await Promise.all([
    activityRemote.listCardio(50, 0),
    activityRemote.listSteps(toLocalDateKey(from), toLocalDateKey(today)),
  ]);
  await upsertCardioFromServer(userId, cardio);
  await upsertStepsFromServer(userId, steps);
}

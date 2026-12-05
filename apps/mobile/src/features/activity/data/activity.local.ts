import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import {
  type CardioDiscipline,
  type CardioIntervalDto,
  type CardioIntervalKind,
  type CardioRoutePoint,
  type CardioSessionDto,
  type CreateCardioSessionInput,
  type DailyStepLogDto,
  type StepSource,
  type UpdateCardioSessionInput,
  computeCardioMetrics,
  downsampleRoutePoints,
  generateUuidV7,
} from '@forja/domain';
import { localDb } from '@/shared/db/client';
import { localCardioIntervals, localCardioSessions, localDailyStepLogs } from '@/shared/db/schema';
import { sqliteSyncQueueStore } from '@/shared/db/sync-queue.store';
import {
  type ClosedInterval,
  type OpenInterval,
  clockElapsedSeconds,
  closeInterval,
  nextIntervalKind,
  pauseClock,
  resumeClock,
  startClock,
} from '../store/cardio-clock';
import { type GpsFix, applyGpsFix, resetGpsAnchor } from '../store/gps-track';
import { estimateStepMetrics } from '../store/step-metrics';
import type {
  LocalCardioIntervalRecord,
  LocalCardioSessionRecord,
  LocalStepLogRecord,
  StepsBiometrics,
} from './activity.types';

// ---------------------------------------------------------------------------
// Cardio
// ---------------------------------------------------------------------------

// Serializa escrituras de borrador: pausar, abrir un bloque y teclear distancia pueden solaparse.
let cardioWriteQueue: Promise<void> = Promise.resolve();

function enqueueCardioWrite<T>(work: () => Promise<T>): Promise<T> {
  const task = cardioWriteQueue.then(work);
  cardioWriteQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

type CardioSessionRow = typeof localCardioSessions.$inferSelect;

function parseRoutePoints(json: string | null): CardioRoutePoint[] {
  if (!json) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as CardioRoutePoint[]) : [];
  } catch {
    return [];
  }
}

function serializeRoutePoints(points: readonly CardioRoutePoint[]): string | null {
  return points.length > 0 ? JSON.stringify(points) : null;
}

async function hydrateCardioSessions(
  rows: CardioSessionRow[],
): Promise<LocalCardioSessionRecord[]> {
  if (rows.length === 0) {
    return [];
  }
  const intervalRows = await localDb
    .select()
    .from(localCardioIntervals)
    .where(
      inArray(
        localCardioIntervals.cardioSessionId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(localCardioIntervals.orderIndex));

  return rows.map((row) => {
    const { routePointsJson, ...rest } = row;
    return {
      ...rest,
      routePoints: parseRoutePoints(routePointsJson),
      intervals: intervalRows
        .filter((interval) => interval.cardioSessionId === row.id)
        .map(({ cardioSessionId: _sessionId, ...interval }) => interval),
    };
  });
}

export async function getCardioSessionByIdLocal(
  sessionId: string,
): Promise<LocalCardioSessionRecord | null> {
  await cardioWriteQueue;
  const [row] = await localDb
    .select()
    .from(localCardioSessions)
    .where(eq(localCardioSessions.id, sessionId))
    .limit(1);
  const [hydrated] = await hydrateCardioSessions(row ? [row] : []);
  return hydrated ?? null;
}

export async function getActiveCardioSessionLocal(
  userId: string,
): Promise<LocalCardioSessionRecord | null> {
  await cardioWriteQueue;
  const [row] = await localDb
    .select()
    .from(localCardioSessions)
    .where(
      and(eq(localCardioSessions.userId, userId), eq(localCardioSessions.status, 'IN_PROGRESS')),
    )
    .orderBy(desc(localCardioSessions.startedAt))
    .limit(1);
  const [hydrated] = await hydrateCardioSessions(row ? [row] : []);
  return hydrated ?? null;
}

export async function listCompletedCardioLocal(
  userId: string,
  limit = 30,
): Promise<LocalCardioSessionRecord[]> {
  await cardioWriteQueue;
  const rows = await localDb
    .select()
    .from(localCardioSessions)
    .where(and(eq(localCardioSessions.userId, userId), eq(localCardioSessions.status, 'COMPLETED')))
    .orderBy(desc(localCardioSessions.startedAt))
    .limit(limit);
  return hydrateCardioSessions(rows);
}

/** Escribe sesión + hijos. Los hijos se borran explícitamente: no dependemos de ON DELETE CASCADE. */
export function persistCardioSessionLocal(session: LocalCardioSessionRecord): Promise<void> {
  return enqueueCardioWrite(async () => {
    const { intervals, routePoints, ...rest } = session;
    const columns = {
      ...rest,
      routePointsJson: serializeRoutePoints(routePoints),
    };
    // Las columnas gps_* y route_points_json las escribe la tarea de ubicación: pisarlas con
    // el estado en memoria de la UI (que va por detrás) borraría recorrido ya medido.
    const {
      id: _id,
      createdAt: _createdAt,
      gpsEnabled: _gpsEnabled,
      gpsDistanceMeters: _gpsDistance,
      gpsLastLat: _gpsLat,
      gpsLastLon: _gpsLon,
      gpsLastTimestampMs: _gpsTs,
      gpsLastAccuracyMeters: _gpsAcc,
      routePointsJson: _routePointsJson,
      ...mutable
    } = columns;
    await localDb
      .insert(localCardioSessions)
      .values(columns)
      .onConflictDoUpdate({ target: localCardioSessions.id, set: mutable });

    await localDb
      .delete(localCardioIntervals)
      .where(eq(localCardioIntervals.cardioSessionId, session.id));
    for (const [index, interval] of intervals.entries()) {
      await localDb.insert(localCardioIntervals).values({
        id: interval.id,
        cardioSessionId: session.id,
        orderIndex: index,
        kind: interval.kind,
        durationSeconds: interval.durationSeconds,
        distanceMeters: interval.distanceMeters,
      });
    }
  });
}

function deriveMetrics(
  session: Pick<
    LocalCardioSessionRecord,
    'discipline' | 'durationSeconds' | 'distanceKm' | 'rpe' | 'bodyWeightKgSnapshot'
  >,
) {
  return computeCardioMetrics({
    discipline: session.discipline,
    durationSeconds: Math.max(1, session.durationSeconds),
    distanceKm: session.distanceKm,
    rpe: session.rpe,
    weightKg: session.bodyWeightKgSnapshot,
  });
}

const NO_GPS = {
  gpsEnabled: false,
  gpsDistanceMeters: 0,
  gpsLastLat: null,
  gpsLastLon: null,
  gpsLastTimestampMs: null,
  gpsLastAccuracyMeters: null,
  routePoints: [] as CardioRoutePoint[],
};

export interface StartLiveCardioInput {
  userId: string;
  discipline: CardioDiscipline;
  bodyWeightKg: number | null;
  effortMeters?: number | null;
  gpsEnabled?: boolean;
}

export async function startLiveCardioOffline(
  input: StartLiveCardioInput,
): Promise<LocalCardioSessionRecord> {
  const now = Date.now();
  const clock = startClock(now);
  const iso = new Date(now).toISOString();
  const session: LocalCardioSessionRecord = {
    id: generateUuidV7(),
    userId: input.userId,
    discipline: input.discipline,
    mode: 'LIVE',
    status: 'IN_PROGRESS',
    startedAt: iso,
    durationSeconds: 0,
    clockBaseSeconds: clock.baseSeconds,
    clockResumedAt: clock.resumedAt,
    openIntervalKind: null,
    openIntervalStartSeconds: null,
    effortMeters: input.effortMeters ?? null,
    ...NO_GPS,
    gpsEnabled: input.gpsEnabled ?? false,
    distanceKm: null,
    rpe: null,
    bodyWeightKgSnapshot: input.bodyWeightKg,
    estimatedCaloriesKcal: 0,
    notes: null,
    syncStatus: 'PENDING',
    createdAt: iso,
    updatedAt: iso,
    intervals: [],
  };
  await persistCardioSessionLocal(session);
  return session;
}

export function elapsedSecondsOf(session: LocalCardioSessionRecord, nowMs: number): number {
  return clockElapsedSeconds(
    { baseSeconds: session.clockBaseSeconds, resumedAt: session.clockResumedAt },
    nowMs,
  );
}

export function setCardioClockPaused(
  session: LocalCardioSessionRecord,
  paused: boolean,
  nowMs: number,
): LocalCardioSessionRecord {
  const clock = { baseSeconds: session.clockBaseSeconds, resumedAt: session.clockResumedAt };
  const next = paused ? pauseClock(clock, nowMs) : resumeClock(clock, nowMs);
  return {
    ...session,
    clockBaseSeconds: next.baseSeconds,
    clockResumedAt: next.resumedAt,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

function appendInterval(
  intervals: LocalCardioIntervalRecord[],
  closed: ClosedInterval | null,
): LocalCardioIntervalRecord[] {
  if (!closed) {
    return intervals;
  }
  return [...intervals, { id: generateUuidV7(), orderIndex: intervals.length, ...closed }];
}

/** Cierra el bloque abierto (si hay) y abre el siguiente, alternando esfuerzo/pausa. */
export function toggleCardioInterval(
  session: LocalCardioSessionRecord,
  nowMs: number,
): LocalCardioSessionRecord {
  const elapsed = elapsedSecondsOf(session, nowMs);
  const open: OpenInterval | null =
    session.openIntervalKind !== null && session.openIntervalStartSeconds !== null
      ? { kind: session.openIntervalKind, startSeconds: session.openIntervalStartSeconds }
      : null;
  return {
    ...session,
    intervals: appendInterval(
      session.intervals,
      closeInterval(open, elapsed, session.effortMeters),
    ),
    openIntervalKind: nextIntervalKind(session.openIntervalKind),
    openIntervalStartSeconds: elapsed,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export interface CompleteLiveCardioInput {
  session: LocalCardioSessionRecord;
  distanceKm: number | null;
  rpe: number | null;
  notes: string | null;
  bodyWeightKg: number | null;
}

function toCreatePayload(session: LocalCardioSessionRecord): CreateCardioSessionInput {
  return {
    id: session.id,
    ...toUpdatePayload(session),
    routePoints: downsampleRoutePoints(session.routePoints),
  };
}

function toUpdatePayload(session: LocalCardioSessionRecord): UpdateCardioSessionInput {
  return {
    discipline: session.discipline,
    mode: session.mode,
    startedAt: session.startedAt,
    durationSeconds: Math.max(1, session.durationSeconds),
    distanceKm: session.distanceKm,
    rpe: session.rpe,
    notes: session.notes,
    intervals: session.intervals.map((interval, index) => ({
      id: interval.id,
      orderIndex: index,
      kind: interval.kind,
      durationSeconds: interval.durationSeconds,
      distanceMeters: interval.distanceMeters,
    })),
  };
}

async function enqueueCardio(
  operation: 'CREATE' | 'UPDATE' | 'DELETE',
  sessionId: string,
  payload: unknown,
): Promise<void> {
  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'cardio_session',
    entityId: sessionId,
    operation,
    payloadJson: JSON.stringify(payload),
    createdAt: new Date().toISOString(),
  });
}

export async function completeLiveCardioOffline(
  input: CompleteLiveCardioInput,
): Promise<LocalCardioSessionRecord> {
  const nowMs = Date.now();
  // Releemos los puntos GPS acumulados en SQLite (incluidos los capturados con pantalla apagada).
  const persisted = await getCardioSessionByIdLocal(input.session.id);
  const routePoints = downsampleRoutePoints(persisted?.routePoints ?? input.session.routePoints);
  const paused = setCardioClockPaused(input.session, true, nowMs);
  const durationSeconds = Math.max(1, elapsedSecondsOf(paused, nowMs));
  const open: OpenInterval | null =
    paused.openIntervalKind !== null && paused.openIntervalStartSeconds !== null
      ? { kind: paused.openIntervalKind, startSeconds: paused.openIntervalStartSeconds }
      : null;

  const base: LocalCardioSessionRecord = {
    ...paused,
    routePoints,
    status: 'COMPLETED',
    durationSeconds,
    intervals: appendInterval(
      paused.intervals,
      closeInterval(open, durationSeconds, paused.effortMeters),
    ),
    openIntervalKind: null,
    openIntervalStartSeconds: null,
    distanceKm: input.distanceKm,
    rpe: input.rpe,
    notes: input.notes,
    bodyWeightKgSnapshot: input.bodyWeightKg ?? paused.bodyWeightKgSnapshot,
    syncStatus: 'PENDING',
  };
  const completed = {
    ...base,
    estimatedCaloriesKcal: deriveMetrics(base).estimatedCaloriesKcal,
    updatedAt: new Date(nowMs).toISOString(),
  };

  await persistCardioSessionLocal(completed);
  await enqueueCardio('CREATE', completed.id, toCreatePayload(completed));
  return completed;
}

export interface ManualCardioInput {
  userId: string;
  discipline: CardioDiscipline;
  startedAt: string;
  durationSeconds: number;
  distanceKm: number | null;
  rpe: number | null;
  notes: string | null;
  bodyWeightKg: number | null;
}

export async function saveManualCardioOffline(
  input: ManualCardioInput,
): Promise<LocalCardioSessionRecord> {
  const now = new Date().toISOString();
  const base: LocalCardioSessionRecord = {
    id: generateUuidV7(),
    userId: input.userId,
    discipline: input.discipline,
    mode: 'MANUAL',
    status: 'COMPLETED',
    startedAt: input.startedAt,
    durationSeconds: input.durationSeconds,
    clockBaseSeconds: input.durationSeconds,
    clockResumedAt: null,
    openIntervalKind: null,
    openIntervalStartSeconds: null,
    effortMeters: null,
    ...NO_GPS,
    distanceKm: input.distanceKm,
    rpe: input.rpe,
    bodyWeightKgSnapshot: input.bodyWeightKg,
    estimatedCaloriesKcal: 0,
    notes: input.notes,
    syncStatus: 'PENDING',
    createdAt: now,
    updatedAt: now,
    intervals: [],
  };
  const session = { ...base, estimatedCaloriesKcal: deriveMetrics(base).estimatedCaloriesKcal };
  await persistCardioSessionLocal(session);
  await enqueueCardio('CREATE', session.id, toCreatePayload(session));
  return session;
}

export async function updateCardioOffline(
  session: LocalCardioSessionRecord,
): Promise<LocalCardioSessionRecord> {
  const updated: LocalCardioSessionRecord = {
    ...session,
    syncStatus: 'PENDING',
    estimatedCaloriesKcal: deriveMetrics(session).estimatedCaloriesKcal,
    updatedAt: new Date().toISOString(),
  };
  await persistCardioSessionLocal(updated);
  await enqueueCardio('UPDATE', updated.id, toUpdatePayload(updated));
  return updated;
}

export async function deleteCardioOffline(sessionId: string): Promise<void> {
  await enqueueCardioWrite(async () => {
    await localDb
      .delete(localCardioIntervals)
      .where(eq(localCardioIntervals.cardioSessionId, sessionId));
    await localDb.delete(localCardioSessions).where(eq(localCardioSessions.id, sessionId));
  });
  await enqueueCardio('DELETE', sessionId, { id: sessionId });
}

/** Descarta un cardio en vivo abandonado: nunca llegó al servidor, así que no se encola nada. */
export async function discardActiveCardioLocal(sessionId: string): Promise<void> {
  await enqueueCardioWrite(async () => {
    await localDb
      .delete(localCardioIntervals)
      .where(eq(localCardioIntervals.cardioSessionId, sessionId));
    await localDb.delete(localCardioSessions).where(eq(localCardioSessions.id, sessionId));
  });
}

/** El servidor es la autoridad de calorías: tras sincronizar adoptamos sus números. */
export async function applyServerCardioLocal(dto: CardioSessionDto): Promise<void> {
  await enqueueCardioWrite(async () => {
    await localDb
      .update(localCardioSessions)
      .set({
        estimatedCaloriesKcal: dto.estimatedCaloriesKcal,
        bodyWeightKgSnapshot: dto.bodyWeightKgSnapshot,
        syncStatus: 'SYNCED',
        updatedAt: dto.updatedAt,
      })
      .where(eq(localCardioSessions.id, dto.id));
  });
}

export async function upsertCardioFromServer(
  userId: string,
  dtos: readonly CardioSessionDto[],
): Promise<void> {
  for (const dto of dtos) {
    const existing = await getCardioSessionByIdLocal(dto.id);
    // Cambios locales sin sincronizar mandan sobre lo que dice el servidor.
    if (existing && existing.syncStatus === 'PENDING') {
      continue;
    }
    await persistCardioSessionLocal({
      id: dto.id,
      userId,
      discipline: dto.discipline,
      mode: dto.mode,
      status: 'COMPLETED',
      startedAt: dto.startedAt,
      durationSeconds: dto.durationSeconds,
      clockBaseSeconds: dto.durationSeconds,
      clockResumedAt: null,
      openIntervalKind: null,
      openIntervalStartSeconds: null,
      effortMeters: null,
      ...NO_GPS,
      routePoints: dto.routePoints,
      distanceKm: dto.distanceKm,
      rpe: dto.rpe,
      bodyWeightKgSnapshot: dto.bodyWeightKgSnapshot,
      estimatedCaloriesKcal: dto.estimatedCaloriesKcal,
      notes: dto.notes,
      syncStatus: 'SYNCED',
      createdAt: dto.createdAt,
      updatedAt: dto.updatedAt,
      intervals: dto.intervals.map(mapIntervalDto),
    });
    if (dto.routePoints.length > 0) {
      await enqueueCardioWrite(async () => {
        await localDb
          .update(localCardioSessions)
          .set({ routePointsJson: serializeRoutePoints(dto.routePoints) })
          .where(eq(localCardioSessions.id, dto.id));
      });
    }
  }
}

function mapIntervalDto(dto: CardioIntervalDto): LocalCardioIntervalRecord {
  return {
    id: dto.id,
    orderIndex: dto.orderIndex,
    kind: dto.kind as CardioIntervalKind,
    durationSeconds: dto.durationSeconds,
    distanceMeters: dto.distanceMeters,
  };
}

// ---------------------------------------------------------------------------
// Pasos diarios
// ---------------------------------------------------------------------------

let stepWriteQueue: Promise<void> = Promise.resolve();

export async function getStepLogLocal(
  userId: string,
  date: string,
): Promise<LocalStepLogRecord | null> {
  await stepWriteQueue;
  const [row] = await localDb
    .select()
    .from(localDailyStepLogs)
    .where(and(eq(localDailyStepLogs.userId, userId), eq(localDailyStepLogs.date, date)))
    .limit(1);
  return row ?? null;
}

export async function listStepLogsLocal(
  userId: string,
  from: string,
  to: string,
): Promise<LocalStepLogRecord[]> {
  await stepWriteQueue;
  return localDb
    .select()
    .from(localDailyStepLogs)
    .where(
      and(
        eq(localDailyStepLogs.userId, userId),
        gte(localDailyStepLogs.date, from),
        lte(localDailyStepLogs.date, to),
      ),
    )
    .orderBy(asc(localDailyStepLogs.date));
}

export interface SaveStepsInput {
  userId: string;
  date: string;
  steps: number;
  source: StepSource;
  biometrics: StepsBiometrics | null;
}

export async function saveDailyStepsOffline(input: SaveStepsInput): Promise<LocalStepLogRecord> {
  const task = stepWriteQueue.then(async () => {
    const now = new Date().toISOString();
    const metrics = estimateStepMetrics(input.steps, input.biometrics);
    const [existing] = await localDb
      .select()
      .from(localDailyStepLogs)
      .where(
        and(eq(localDailyStepLogs.userId, input.userId), eq(localDailyStepLogs.date, input.date)),
      )
      .limit(1);

    const record: LocalStepLogRecord = {
      id: existing?.id ?? generateUuidV7(),
      userId: input.userId,
      date: input.date,
      steps: input.steps,
      source: input.source,
      ...metrics,
      syncStatus: 'PENDING',
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await localDb
      .insert(localDailyStepLogs)
      .values(record)
      .onConflictDoUpdate({
        target: [localDailyStepLogs.userId, localDailyStepLogs.date],
        set: {
          steps: record.steps,
          source: record.source,
          distanceKm: record.distanceKm,
          estimatedCaloriesKcal: record.estimatedCaloriesKcal,
          syncStatus: 'PENDING',
          updatedAt: now,
        },
      });
    return record;
  });
  stepWriteQueue = task.then(
    () => undefined,
    () => undefined,
  );
  const record = await task;

  await sqliteSyncQueueStore.enqueue({
    id: generateUuidV7(),
    entityType: 'daily_step_log',
    entityId: record.id,
    operation: 'UPDATE',
    payloadJson: JSON.stringify({
      date: record.date,
      steps: record.steps,
      source: record.source,
    }),
    createdAt: record.updatedAt,
  });
  return record;
}

export async function applyServerStepLogLocal(userId: string, dto: DailyStepLogDto): Promise<void> {
  const task = stepWriteQueue.then(async () => {
    await localDb
      .insert(localDailyStepLogs)
      .values({
        id: dto.id,
        userId,
        date: dto.date,
        steps: dto.steps,
        source: dto.source,
        distanceKm: dto.distanceKm,
        estimatedCaloriesKcal: dto.estimatedCaloriesKcal,
        syncStatus: 'SYNCED',
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
      })
      .onConflictDoUpdate({
        target: [localDailyStepLogs.userId, localDailyStepLogs.date],
        set: {
          steps: dto.steps,
          source: dto.source,
          distanceKm: dto.distanceKm,
          estimatedCaloriesKcal: dto.estimatedCaloriesKcal,
          syncStatus: 'SYNCED',
          updatedAt: dto.updatedAt,
        },
      });
  });
  stepWriteQueue = task.then(
    () => undefined,
    () => undefined,
  );
  await task;
}

export async function upsertStepsFromServer(
  userId: string,
  dtos: readonly DailyStepLogDto[],
): Promise<void> {
  for (const dto of dtos) {
    const existing = await getStepLogLocal(userId, dto.date);
    if (existing && existing.syncStatus === 'PENDING') {
      continue;
    }
    await applyServerStepLogLocal(userId, dto);
  }
}

// ---------------------------------------------------------------------------
// GPS (lo invoca la tarea de ubicación, posiblemente sin la UI viva)
// ---------------------------------------------------------------------------

async function getActiveGpsSessionRow(): Promise<CardioSessionRow | null> {
  const [row] = await localDb
    .select()
    .from(localCardioSessions)
    .where(
      and(eq(localCardioSessions.status, 'IN_PROGRESS'), eq(localCardioSessions.gpsEnabled, true)),
    )
    .orderBy(desc(localCardioSessions.startedAt))
    .limit(1);
  return row ?? null;
}

/**
 * Suma una tanda de puntos a la sesión en curso. Ignora los puntos anteriores a la última
 * reanudación y todo lo que llegue con el cronómetro en pausa: ahí no hay recorrido que medir.
 */
export function applyGpsFixesToActiveSession(fixes: readonly GpsFix[]): Promise<void> {
  return enqueueCardioWrite(async () => {
    const row = await getActiveGpsSessionRow();
    if (!row || row.clockResumedAt === null || fixes.length === 0) {
      return;
    }
    const resumedAtMs = new Date(row.clockResumedAt).getTime();
    let state = {
      distanceMeters: row.gpsDistanceMeters,
      last:
        row.gpsLastLat !== null && row.gpsLastLon !== null && row.gpsLastTimestampMs !== null
          ? {
              latitude: row.gpsLastLat,
              longitude: row.gpsLastLon,
              accuracyMeters: row.gpsLastAccuracyMeters,
              timestampMs: row.gpsLastTimestampMs,
            }
          : null,
    };

    let routePoints = parseRoutePoints(row.routePointsJson);
    let addedPoints = false;

    for (const fix of [...fixes].sort((a, b) => a.timestampMs - b.timestampMs)) {
      if (fix.timestampMs >= resumedAtMs) {
        const applied = applyGpsFix(state, fix, row.discipline);
        state = applied.state;
        if (applied.accepted) {
          const elapsedSeconds = clockElapsedSeconds(
            { baseSeconds: row.clockBaseSeconds, resumedAt: row.clockResumedAt },
            fix.timestampMs,
          );
          routePoints.push({
            lat: fix.latitude,
            lon: fix.longitude,
            elapsedSeconds,
            distanceMeters: Math.round(state.distanceMeters * 10) / 10,
          });
          addedPoints = true;
        }
      }
    }

    if (addedPoints && routePoints.length > 1500) {
      routePoints = downsampleRoutePoints(routePoints, 1200);
    }

    await localDb
      .update(localCardioSessions)
      .set({
        gpsDistanceMeters: state.distanceMeters,
        gpsLastLat: state.last?.latitude ?? null,
        gpsLastLon: state.last?.longitude ?? null,
        gpsLastTimestampMs: state.last?.timestampMs ?? null,
        gpsLastAccuracyMeters: state.last?.accuracyMeters ?? null,
        ...(addedPoints ? { routePointsJson: serializeRoutePoints(routePoints) } : {}),
      })
      .where(eq(localCardioSessions.id, row.id));
  });
}

/** Al pausar o reanudar se vuelve a anclar, para no contar el desplazamiento mientras estuvo pausado. */
export function resetCardioGpsAnchor(sessionId: string): Promise<void> {
  return enqueueCardioWrite(async () => {
    const [row] = await localDb
      .select()
      .from(localCardioSessions)
      .where(eq(localCardioSessions.id, sessionId))
      .limit(1);
    if (!row) {
      return;
    }
    const reset = resetGpsAnchor({ distanceMeters: row.gpsDistanceMeters, last: null });
    await localDb
      .update(localCardioSessions)
      .set({
        gpsDistanceMeters: reset.distanceMeters,
        gpsLastLat: null,
        gpsLastLon: null,
        gpsLastTimestampMs: null,
        gpsLastAccuracyMeters: null,
      })
      .where(eq(localCardioSessions.id, sessionId));
  });
}

export async function readCardioGpsProgress(
  sessionId: string,
): Promise<{ distanceMeters: number; lastTimestampMs: number | null } | null> {
  await cardioWriteQueue;
  const [row] = await localDb
    .select({
      distance: localCardioSessions.gpsDistanceMeters,
      lastTs: localCardioSessions.gpsLastTimestampMs,
    })
    .from(localCardioSessions)
    .where(eq(localCardioSessions.id, sessionId))
    .limit(1);
  return row ? { distanceMeters: row.distance, lastTimestampMs: row.lastTs } : null;
}

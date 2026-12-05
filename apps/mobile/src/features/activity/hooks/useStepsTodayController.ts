import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ACTIVITY_LIMITS } from '@forja/domain';
import { toLocalDateKey } from '@/shared/lib/format';
import { emitLocalEvent } from '@/shared/lib/local-events';
import { getStepLogLocal, listStepLogsLocal, saveDailyStepsOffline } from '../data/activity.local';
import type { LocalStepLogRecord } from '../data/activity.types';
import { refreshActivityFromServer, syncPendingActivity } from '../data/activity.remote';
import { type StepReaderStatus, getStepReader } from '../data/health-steps';
import {
  STEP_SYNC_WINDOW_DAYS,
  recentStepDates,
  shouldAdoptHealthSteps,
} from '../store/health-steps-policy';
import { estimateStepMetrics } from '../store/step-metrics';
import { distanceToDisplay } from './activity-format';
import { useActivityProfile } from './useActivityProfile';

interface SensorSyncOutcome {
  todayLog: LocalStepLogRecord | null;
  changedAny: boolean;
}

const LIVE_PERSIST_DEBOUNCE_MS = 2500;

export function useStepsTodayController() {
  const { userId, biometrics, distanceUnit, dailyStepGoal } = useActivityProfile();
  const [log, setLog] = useState<LocalStepLogRecord | null>(null);
  const [liveDelta, setLiveDelta] = useState(0);
  const [focused, setFocused] = useState(false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [liveSessionEpoch, setLiveSessionEpoch] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sensorStatus, setSensorStatus] = useState<StepReaderStatus>('UNAVAILABLE');
  const [enabling, setEnabling] = useState(false);
  const [sensorError, setSensorError] = useState<string | null>(null);

  const biometricsRef = useRef(biometrics);
  biometricsRef.current = biometrics;

  const currentDayRef = useRef(toLocalDateKey(new Date()));
  const liveBaseStepsRef = useRef(0);
  const liveDeltaRef = useRef(0);
  const highWaterStepsRef = useRef(0);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const today = toLocalDateKey(new Date());

  const resetIfDayChanged = useCallback((todayKey: string) => {
    if (currentDayRef.current !== todayKey) {
      currentDayRef.current = todayKey;
      liveBaseStepsRef.current = 0;
      liveDeltaRef.current = 0;
      highWaterStepsRef.current = 0;
    }
  }, []);

  const persistLiveStepsNow = useCallback(async () => {
    if (persistTimerRef.current) {
      clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    const delta = liveDeltaRef.current;
    if (!userId || delta <= 0) {
      return;
    }
    const todayKey = toLocalDateKey(new Date());
    resetIfDayChanged(todayKey);
    const targetSteps = Math.min(
      ACTIVITY_LIMITS.maxDailySteps,
      Math.max(highWaterStepsRef.current, liveBaseStepsRef.current + delta),
    );
    highWaterStepsRef.current = targetSteps;
    const reader = getStepReader();
    const saved = await saveDailyStepsOffline({
      userId,
      date: todayKey,
      steps: targetSteps,
      source: reader.source,
      biometrics: biometricsRef.current,
    });
    setLog(saved);
    emitLocalEvent('steps-updated');
    void syncPendingActivity().catch(() => undefined);
  }, [userId, resetIfDayChanged]);

  /** Sincroniza los últimos 7 días desde el sensor del dispositivo hacia SQLite y la cola offline. */
  const syncFromDeviceSensor = useCallback(async (): Promise<SensorSyncOutcome> => {
    if (!userId) {
      return { todayLog: null, changedAny: false };
    }
    const reader = getStepReader();
    const status = await reader.getStatus();
    setSensorStatus(status);
    if (status !== 'READY') {
      return { todayLog: null, changedAny: false };
    }

    const todayKey = toLocalDateKey(new Date());
    const dates = recentStepDates(todayKey, STEP_SYNC_WINDOW_DAYS);
    const from = dates[0] ?? todayKey;
    const localRows = await listStepLogsLocal(userId, from, todayKey);
    const localByDate = new Map(localRows.map((row) => [row.date, row]));

    let todayLog: LocalStepLogRecord | null = null;
    let changedAny = false;

    for (const date of dates) {
      const sensorSteps = await reader.readStepsForDate(date);
      const local = localByDate.get(date) ?? null;
      if (sensorSteps === null || !shouldAdoptHealthSteps(local, sensorSteps)) {
        continue;
      }
      const saved = await saveDailyStepsOffline({
        userId,
        date,
        steps: sensorSteps,
        source: reader.source,
        biometrics: biometricsRef.current,
      });
      changedAny = true;
      if (date === todayKey) {
        todayLog = saved;
      }
    }

    if (changedAny) {
      emitLocalEvent('steps-updated');
    }

    return { todayLog, changedAny };
  }, [userId]);

  const refreshAll = useCallback(
    async (isCancelled: () => boolean) => {
      if (!userId) {
        return;
      }
      const todayKey = toLocalDateKey(new Date());
      resetIfDayChanged(todayKey);

      const local = await getStepLogLocal(userId, todayKey);
      let latestSteps = Math.max(highWaterStepsRef.current, local?.steps ?? 0);
      if (!isCancelled()) {
        setLog(local);
      }

      const { todayLog } = await syncFromDeviceSensor();
      if (todayLog) {
        latestSteps = Math.max(latestSteps, todayLog.steps);
        if (!isCancelled()) {
          setLog(todayLog);
        }
      }

      highWaterStepsRef.current = latestSteps;
      liveBaseStepsRef.current = latestSteps;
      liveDeltaRef.current = 0;
      if (!isCancelled()) {
        setLiveDelta(0);
        setLiveSessionEpoch((n) => n + 1);
      }

      try {
        await refreshActivityFromServer(userId);
        const refreshed = await getStepLogLocal(userId, todayKey);
        if (!isCancelled() && refreshed) {
          setLog(refreshed);
          const currentDisplayed = Math.max(
            highWaterStepsRef.current,
            liveBaseStepsRef.current + liveDeltaRef.current,
          );
          if (refreshed.steps > currentDisplayed) {
            highWaterStepsRef.current = refreshed.steps;
            liveBaseStepsRef.current = refreshed.steps;
            liveDeltaRef.current = 0;
            setLiveDelta(0);
            setLiveSessionEpoch((n) => n + 1);
          }
          emitLocalEvent('steps-updated');
        }
      } catch {
        // Sin conexión: la tarjeta sigue funcionando desde SQLite.
      }
    },
    [userId, resetIfDayChanged, syncFromDeviceSensor],
  );

  const enableStepCounter = useCallback(async () => {
    setEnabling(true);
    setSensorError(null);
    try {
      const reader = getStepReader();
      const granted = await reader.requestAccess();
      if (granted) {
        const { todayLog, changedAny } = await syncFromDeviceSensor();
        if (todayLog) {
          const next = Math.max(highWaterStepsRef.current, todayLog.steps);
          highWaterStepsRef.current = next;
          liveBaseStepsRef.current = next;
          liveDeltaRef.current = 0;
          setLiveDelta(0);
          setLog(todayLog);
        }
        if (changedAny) {
          void syncPendingActivity().catch(() => undefined);
        }
        setLiveSessionEpoch((n) => n + 1);
      } else {
        setSensorError(
          'Permiso de actividad física no otorgado. Podés activarlo desde Ajustes o cargar tus pasos manualmente.',
        );
      }
      setSensorStatus(await reader.getStatus());
    } finally {
      setEnabling(false);
    }
  }, [syncFromDeviceSensor]);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      let cancelled = false;
      void refreshAll(() => cancelled);
      return () => {
        cancelled = true;
        setFocused(false);
        void persistLiveStepsNow();
      };
    }, [refreshAll, persistLiveStepsNow]),
  );

  // Al volver del bloqueo directo sobre Hoy (sin cambiar de pestaña), releemos el sensor y el servidor.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const isNowActive = nextState === 'active';
      setAppActive(isNowActive);
      if (!isNowActive) {
        void persistLiveStepsNow();
      } else if (focused) {
        void refreshAll(() => false);
      }
    });
    return () => {
      subscription.remove();
    };
  }, [focused, refreshAll, persistLiveStepsNow]);

  // Sensor de hardware paso a paso: solo activo cuando Hoy está visible en pantalla.
  useEffect(() => {
    if (!focused || !appActive || sensorStatus !== 'READY' || !userId) {
      return;
    }
    const reader = getStepReader();
    if (!reader.subscribeLiveSteps) {
      return;
    }
    const unsubscribe = reader.subscribeLiveSteps((delta) => {
      // El delta del hardware es monotónico dentro de una misma sesión de escucha.
      if (delta <= liveDeltaRef.current) {
        return;
      }
      liveDeltaRef.current = delta;
      const nextTotal = Math.min(ACTIVITY_LIMITS.maxDailySteps, liveBaseStepsRef.current + delta);
      if (nextTotal > highWaterStepsRef.current) {
        highWaterStepsRef.current = nextTotal;
      }
      setLiveDelta(delta);
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current);
      }
      persistTimerRef.current = setTimeout(() => {
        void persistLiveStepsNow();
      }, LIVE_PERSIST_DEBOUNCE_MS);
    });
    return () => {
      unsubscribe();
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
    };
  }, [focused, appActive, sensorStatus, userId, liveSessionEpoch, persistLiveStepsNow]);

  const displayedSteps = Math.max(
    highWaterStepsRef.current,
    log?.steps ?? 0,
    Math.min(ACTIVITY_LIMITS.maxDailySteps, liveBaseStepsRef.current + liveDelta),
  );

  const liveMetrics = useMemo(() => {
    if (log && displayedSteps === log.steps) {
      return {
        distanceKm: log.distanceKm,
        estimatedCaloriesKcal: log.estimatedCaloriesKcal,
      };
    }
    return estimateStepMetrics(displayedSteps, biometrics);
  }, [log, displayedSteps, biometrics]);

  const openSheet = useCallback(() => {
    setInput(displayedSteps > 0 ? String(displayedSteps) : '');
    setError(null);
    setSheetOpen(true);
  }, [displayedSteps]);

  const save = useCallback(async () => {
    const steps = Number(input.replace(/\D/g, ''));
    if (input.trim() === '' || !Number.isInteger(steps) || steps > ACTIVITY_LIMITS.maxDailySteps) {
      setError(
        `Ingresá un número entre 0 y ${ACTIVITY_LIMITS.maxDailySteps.toLocaleString('es-AR')}.`,
      );
      return;
    }
    setSaving(true);
    try {
      const saved = await saveDailyStepsOffline({
        userId,
        date: today,
        steps,
        source: 'MANUAL',
        biometrics: biometricsRef.current,
      });
      highWaterStepsRef.current = saved.steps;
      liveBaseStepsRef.current = saved.steps;
      liveDeltaRef.current = 0;
      setLiveDelta(0);
      setLiveSessionEpoch((n) => n + 1);
      setLog(saved);
      setSheetOpen(false);
      emitLocalEvent('steps-updated');
      void syncPendingActivity().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  }, [input, userId, today]);

  return {
    steps: displayedSteps,
    goal: dailyStepGoal,
    progress: dailyStepGoal > 0 ? Math.min(1, displayedSteps / dailyStepGoal) : 0,
    distanceKm: liveMetrics.distanceKm,
    distanceDisplay: distanceToDisplay(liveMetrics.distanceKm, distanceUnit) ?? 0,
    distanceUnit,
    caloriesKcal: liveMetrics.estimatedCaloriesKcal,
    hasLog: log !== null || displayedSteps > 0,
    pendingSync: log?.syncStatus === 'PENDING' || liveDelta > 0,
    sensorStatus,
    enabling,
    sensorError,
    enableStepCounter,
    sheetOpen,
    input,
    error,
    saving,
    setInput,
    openSheet,
    closeSheet: () => setSheetOpen(false),
    save,
  };
}

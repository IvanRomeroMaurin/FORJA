import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ACTIVITY_LIMITS } from '@forja/domain';
import { toLocalDateKey } from '@/shared/lib/format';
import { getStepLogLocal, listStepLogsLocal, saveDailyStepsOffline } from '../data/activity.local';
import type { LocalStepLogRecord } from '../data/activity.types';
import { refreshActivityFromServer, syncPendingActivity } from '../data/activity.remote';
import { type StepReaderStatus, getStepReader } from '../data/health-steps';
import {
  STEP_SYNC_WINDOW_DAYS,
  recentStepDates,
  shouldAdoptHealthSteps,
} from '../store/health-steps-policy';
import { distanceToDisplay } from './activity-format';
import { useActivityProfile } from './useActivityProfile';

interface SensorSyncOutcome {
  todayLog: LocalStepLogRecord | null;
  changedAny: boolean;
}

export function useStepsTodayController() {
  const { userId, biometrics, distanceUnit, dailyStepGoal } = useActivityProfile();
  const [log, setLog] = useState<LocalStepLogRecord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sensorStatus, setSensorStatus] = useState<StepReaderStatus>('UNAVAILABLE');
  const [enabling, setEnabling] = useState(false);
  const [sensorError, setSensorError] = useState<string | null>(null);

  const today = toLocalDateKey(new Date());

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
        biometrics,
      });
      changedAny = true;
      if (date === todayKey) {
        todayLog = saved;
      }
    }

    return { todayLog, changedAny };
  }, [userId, biometrics]);

  const enableStepCounter = useCallback(async () => {
    setEnabling(true);
    setSensorError(null);
    try {
      const reader = getStepReader();
      const granted = await reader.requestAccess();
      if (granted) {
        const { todayLog, changedAny } = await syncFromDeviceSensor();
        if (todayLog) {
          setLog(todayLog);
        }
        if (changedAny) {
          void syncPendingActivity().catch(() => undefined);
        }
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
      if (!userId) {
        return;
      }
      let cancelled = false;
      void (async () => {
        const local = await getStepLogLocal(userId, toLocalDateKey(new Date()));
        if (!cancelled) {
          setLog(local);
        }

        const { todayLog } = await syncFromDeviceSensor();
        if (todayLog && !cancelled) {
          setLog(todayLog);
        }

        try {
          await refreshActivityFromServer(userId);
          const refreshed = await getStepLogLocal(userId, toLocalDateKey(new Date()));
          if (!cancelled) {
            setLog(refreshed);
          }
        } catch {
          // Sin conexión: la tarjeta sigue funcionando desde SQLite.
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId, syncFromDeviceSensor]),
  );

  const openSheet = useCallback(() => {
    setInput(log ? String(log.steps) : '');
    setError(null);
    setSheetOpen(true);
  }, [log]);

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
        biometrics,
      });
      setLog(saved);
      setSheetOpen(false);
      void syncPendingActivity().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  }, [input, userId, today, biometrics]);

  const steps = log?.steps ?? 0;
  return {
    steps,
    goal: dailyStepGoal,
    progress: dailyStepGoal > 0 ? Math.min(1, steps / dailyStepGoal) : 0,
    distanceKm: log?.distanceKm ?? 0,
    distanceDisplay: distanceToDisplay(log?.distanceKm ?? 0, distanceUnit) ?? 0,
    distanceUnit,
    caloriesKcal: log?.estimatedCaloriesKcal ?? 0,
    hasLog: log !== null,
    pendingSync: log?.syncStatus === 'PENDING',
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

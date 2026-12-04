import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ACTIVITY_LIMITS } from '@forja/domain';
import { toLocalDateKey } from '@/shared/lib/format';
import { getStepLogLocal, saveDailyStepsOffline } from '../data/activity.local';
import type { LocalStepLogRecord } from '../data/activity.types';
import { refreshActivityFromServer, syncPendingActivity } from '../data/activity.remote';
import { type StepReaderStatus, getStepReader } from '../data/health-steps';
import { shouldAdoptHealthSteps } from '../store/health-steps-policy';
import { distanceToDisplay } from './activity-format';
import { useActivityProfile } from './useActivityProfile';

export function useStepsTodayController() {
  const { userId, biometrics, distanceUnit, dailyStepGoal } = useActivityProfile();
  const [log, setLog] = useState<LocalStepLogRecord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [healthStatus, setHealthStatus] = useState<StepReaderStatus>('UNAVAILABLE');

  const today = toLocalDateKey(new Date());

  /** Lee Health Connect (si hay permiso) y guarda el valor si la política dice que corresponde. */
  const syncFromHealthSource = useCallback(
    async (local: LocalStepLogRecord | null): Promise<LocalStepLogRecord | null> => {
      const reader = getStepReader();
      const status = await reader.getStatus();
      setHealthStatus(status);
      if (status !== 'READY') {
        return null;
      }
      const date = toLocalDateKey(new Date());
      const healthSteps = await reader.readStepsForDate(date);
      if (healthSteps === null || !shouldAdoptHealthSteps(local, healthSteps)) {
        return null;
      }
      return saveDailyStepsOffline({
        userId,
        date,
        steps: healthSteps,
        source: reader.source,
        biometrics,
      });
    },
    [userId, biometrics],
  );

  const connectHealth = useCallback(async () => {
    const reader = getStepReader();
    if (await reader.requestAccess()) {
      const synced = await syncFromHealthSource(log);
      if (synced) {
        setLog(synced);
      }
    }
    setHealthStatus(await reader.getStatus());
  }, [log, syncFromHealthSource]);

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

        const synced = await syncFromHealthSource(local);
        if (synced && !cancelled) {
          setLog(synced);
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
    }, [userId, syncFromHealthSource]),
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
    healthStatus,
    connectHealth,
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

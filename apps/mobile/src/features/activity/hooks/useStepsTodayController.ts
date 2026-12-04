import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ACTIVITY_LIMITS } from '@forja/domain';
import { toLocalDateKey } from '@/shared/lib/format';
import { getStepLogLocal, saveDailyStepsOffline } from '../data/activity.local';
import type { LocalStepLogRecord } from '../data/activity.types';
import { refreshActivityFromServer, syncPendingActivity } from '../data/activity.remote';
import { getStepReader } from '../data/health-steps';
import { distanceToDisplay } from './activity-format';
import { useActivityProfile } from './useActivityProfile';

export function useStepsTodayController() {
  const { userId, biometrics, distanceUnit, dailyStepGoal } = useActivityProfile();
  const [log, setLog] = useState<LocalStepLogRecord | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = toLocalDateKey(new Date());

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

        // Fuente del sistema (Health Connect): hoy no disponible en Expo Go, por eso es opcional.
        const reader = getStepReader();
        if (await reader.isAvailable()) {
          const date = toLocalDateKey(new Date());
          const steps = await reader.readStepsForDate(date);
          if (steps !== null && steps !== local?.steps) {
            const saved = await saveDailyStepsOffline({
              userId,
              date,
              steps,
              source: reader.source,
              biometrics,
            });
            if (!cancelled) {
              setLog(saved);
            }
          }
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
    }, [userId, biometrics]),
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

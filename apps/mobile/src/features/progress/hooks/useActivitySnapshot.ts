import { useCallback, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { calculateStreak, resolveActiveDays } from '@forja/domain';
import { toLocalDateKey } from '@/shared/lib/format';
import { subscribeLocalEvent } from '@/shared/lib/local-events';
import { loadActivitySnapshot } from '../data/progress.local';
import type { ActivitySnapshot } from '../data/progress.types';
import { useProgressProfile } from './useProgressProfile';

const EMPTY: ActivitySnapshot = { workouts: [], cardio: [], stepLogs: [] };

/** Historial local recargado cada vez que la pantalla gana foco o cambian pasos/actividad, con días activos y racha derivados. */
export function useActivitySnapshot() {
  const profile = useProgressProfile();
  const [snapshot, setSnapshot] = useState<ActivitySnapshot>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!profile.userId) {
        return;
      }
      let cancelled = false;
      const reload = () => {
        void loadActivitySnapshot(profile.userId).then((next) => {
          if (!cancelled) {
            setSnapshot(next);
            setLoaded(true);
          }
        });
      };

      reload();
      const unsubSteps = subscribeLocalEvent('steps-updated', reload);
      const unsubActivity = subscribeLocalEvent('activity-updated', reload);
      const appSub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          reload();
        }
      });

      return () => {
        cancelled = true;
        unsubSteps();
        unsubActivity();
        appSub.remove();
      };
    }, [profile.userId]),
  );

  const activeDays = useMemo(
    () =>
      resolveActiveDays({
        workoutDates: snapshot.workouts.map((w) => w.dateKey),
        cardioDates: snapshot.cardio.map((c) => c.dateKey),
        stepLogs: snapshot.stepLogs,
        dailyStepGoal: profile.dailyStepGoal,
      }),
    [snapshot, profile.dailyStepGoal],
  );
  const todayKey = toLocalDateKey(new Date());
  const streak = useMemo(() => calculateStreak(activeDays, todayKey), [activeDays, todayKey]);

  return { ...profile, snapshot, loaded, activeDays, streak, todayKey };
}

import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { kgToLb, resolveNextRoutineDay } from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import { profileRemote } from '@/features/profile';
import {
  type LocalRoutineRecord,
  getActiveRoutineLocal,
  seedDefaultRoutineTemplatesOffline,
} from '@/features/routines';
import {
  type LocalWorkoutSessionRecord,
  getActiveWorkoutSessionLocal,
  listCompletedWorkoutsLocal,
  syncPendingWorkouts,
  upsertWorkoutsFromServer,
  workoutsRemote,
} from '@/features/workouts';

function formatTodayHeading(date: Date): string {
  const formatted = date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function useHomeController() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const [activeRoutine, setActiveRoutine] = useState<LocalRoutineRecord | null>(null);
  const [inProgressWorkout, setInProgressWorkout] = useState<LocalWorkoutSessionRecord | null>(
    null,
  );
  const [recentWorkouts, setRecentWorkouts] = useState<LocalWorkoutSessionRecord[]>([]);

  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });

  useFocusEffect(
    useCallback(() => {
      if (!userId) {
        return;
      }
      void (async () => {
        await seedDefaultRoutineTemplatesOffline();
        const [routine, activeSession, recent] = await Promise.all([
          getActiveRoutineLocal(userId),
          getActiveWorkoutSessionLocal(userId),
          listCompletedWorkoutsLocal(userId, 20),
        ]);
        setActiveRoutine(routine);
        setInProgressWorkout(activeSession);
        setRecentWorkouts(recent);

        // Sincronización silenciosa en background cuando hay conectividad
        try {
          await syncPendingWorkouts();
          const remoteList = await workoutsRemote.list(20, 0);
          await upsertWorkoutsFromServer(userId, remoteList);
          const refreshedRecent = await listCompletedWorkoutsLocal(userId, 20);
          setRecentWorkouts(refreshedRecent);
        } catch {
          // Offline: la pantalla opera 100% desde SQLite local.
        }
      })();
    }, [userId]),
  );

  const overview = overviewQuery.data;
  const weightUnit = overview?.preferences.weightUnit ?? 'kg';
  const rawWeightKg = overview?.profile?.currentWeightKg ?? null;
  const currentWeightDisplay =
    rawWeightKg !== null
      ? weightUnit === 'lb'
        ? `${kgToLb(rawWeightKg)}`
        : `${rawWeightKg}`
      : '—';

  const nextRoutineDay = useMemo(
    () =>
      activeRoutine
        ? resolveNextRoutineDay(activeRoutine.days, recentWorkouts, activeRoutine.id)
        : null,
    [activeRoutine, recentWorkouts],
  );

  return {
    todayLabel: formatTodayHeading(new Date()),
    currentWeightDisplay,
    weightUnit,
    dailyStepGoal: overview?.preferences.dailyStepGoal ?? 8000,
    weeklyWorkoutDaysGoal: overview?.preferences.weeklyWorkoutDaysGoal ?? 4,
    activeRoutine,
    nextRoutineDay,
    inProgressWorkout,
    recentWorkouts,
    resumeLiveWorkout: () => router.push('/workout/live'),
    startRoutineDayWorkout: (routineId: string, routineDayId: string) =>
      router.push({ pathname: '/workout/live', params: { routineId, routineDayId } }),
    startFreeWorkout: () => router.push('/workout/live'),
    openWorkoutDetail: (sessionId: string) =>
      router.push({ pathname: '/workout/[id]', params: { id: sessionId } }),
    openRoutineDetail: (routineId: string) =>
      router.push({ pathname: '/routine/[id]', params: { id: routineId } }),
    openRoutinesTab: () => router.push('/(tabs)/routines'),
    openExercisesTab: () => router.push('/exercises'),
    openProfileTab: () => router.push('/(tabs)/profile'),
  };
}

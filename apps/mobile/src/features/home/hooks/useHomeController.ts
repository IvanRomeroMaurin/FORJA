import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { kgToLb } from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import { profileRemote } from '@/features/profile';
import {
  type LocalRoutineRecord,
  getActiveRoutineLocal,
  seedDefaultRoutineTemplatesOffline,
} from '@/features/routines';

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
        const found = await getActiveRoutineLocal(userId);
        setActiveRoutine(found);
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

  return {
    todayLabel: formatTodayHeading(new Date()),
    currentWeightDisplay,
    weightUnit,
    dailyStepGoal: overview?.preferences.dailyStepGoal ?? 8000,
    weeklyWorkoutDaysGoal: overview?.preferences.weeklyWorkoutDaysGoal ?? 4,
    activeRoutine,
    openRoutineDetail: (routineId: string) =>
      router.push({ pathname: '/routine/[id]', params: { id: routineId } }),
    openRoutinesTab: () => router.push('/(tabs)/routines'),
    openExercisesTab: () => router.push('/(tabs)/exercises'),
    openProfileTab: () => router.push('/(tabs)/profile'),
  };
}

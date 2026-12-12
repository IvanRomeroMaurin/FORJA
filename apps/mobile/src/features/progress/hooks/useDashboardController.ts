import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import {
  addDaysToDateKey,
  startOfWeekDateKey,
  summarizePeriodReport,
  summarizeWeek,
} from '@forja/domain';
import { useActivitySnapshot } from './useActivitySnapshot';

export function useDashboardController() {
  const router = useRouter();
  const activity = useActivitySnapshot();
  const weekStart = startOfWeekDateKey(activity.todayKey);

  const week = useMemo(
    () =>
      summarizeWeek(weekStart, {
        workouts: activity.snapshot.workouts.map((w) => ({
          dateKey: w.dateKey,
          durationMinutes: w.durationMinutes,
          volumeKg: w.volumeKg,
        })),
        cardio: activity.snapshot.cardio,
        stepLogs: activity.snapshot.stepLogs,
        activeDays: activity.activeDays,
      }),
    [activity.snapshot, activity.activeDays, weekStart],
  );

  const weekDays = useMemo(
    () =>
      ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, index) => {
        const dateKey = addDaysToDateKey(weekStart, index);
        return {
          dateKey,
          label,
          active: activity.activeDays.has(dateKey),
          isToday: dateKey === activity.todayKey,
          isFuture: dateKey > activity.todayKey,
        };
      }),
    [weekStart, activity.activeDays, activity.todayKey],
  );

  const todayReport = useMemo(
    () =>
      summarizePeriodReport(
        activity.todayKey,
        activity.todayKey,
        {
          workouts: activity.snapshot.workouts,
          cardio: activity.snapshot.cardio,
          stepLogs: activity.snapshot.stepLogs,
          activeDays: activity.activeDays,
          basalDailyKcal: activity.bmrKcal,
        },
        activity.todayKey,
      ),
    [activity.snapshot, activity.activeDays, activity.todayKey, activity.bmrKcal],
  );

  return {
    weekDays,
    streak: activity.streak,
    week,
    todayReport,
    weightUnit: activity.weightUnit,
    distanceUnit: activity.distanceUnit,
    loaded: activity.loaded,
    openHistory: () => router.navigate('/(tabs)/history'),
    openProgress: () =>
      router.navigate({ pathname: '/(tabs)/history', params: { tab: 'progress' } }),
    openReports: () => router.navigate({ pathname: '/(tabs)/history', params: { tab: 'reports' } }),
  };
}

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  addDaysToDateKey,
  endOfMonthDateKey,
  groupDailyPointsByWeek,
  shiftMonthDateKey,
  startOfMonthDateKey,
  startOfWeekDateKey,
  summarizePeriodReport,
  totalCardioByDiscipline,
} from '@forja/domain';
import { useActivitySnapshot } from './useActivitySnapshot';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function formatShortDayMonth(dateKey: string): string {
  const day = Number(dateKey.slice(8, 10));
  const monthIndex = Number(dateKey.slice(5, 7)) - 1;
  return `${day} ${MONTHS[monthIndex]?.slice(0, 3).toLowerCase() ?? ''}`;
}

export function useReportsController() {
  const router = useRouter();
  const activity = useActivitySnapshot();
  const { todayKey } = activity;

  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [cursorKey, setCursorKey] = useState<string>(todayKey);

  const range = useMemo(() => {
    if (period === 'daily') {
      return { fromKey: cursorKey, toKey: cursorKey };
    }
    if (period === 'weekly') {
      const start = startOfWeekDateKey(cursorKey);
      return { fromKey: start, toKey: addDaysToDateKey(start, 6) };
    }
    const monthStart = startOfMonthDateKey(cursorKey);
    return { fromKey: monthStart, toKey: endOfMonthDateKey(monthStart) };
  }, [period, cursorKey]);

  const isCurrentPeriod = useMemo(() => {
    if (period === 'daily') {
      return cursorKey === todayKey;
    }
    if (period === 'weekly') {
      return range.fromKey === startOfWeekDateKey(todayKey);
    }
    return range.fromKey === startOfMonthDateKey(todayKey);
  }, [period, cursorKey, todayKey, range.fromKey]);

  const periodLabel = useMemo(() => {
    if (period === 'daily') {
      if (cursorKey === todayKey) return `Hoy · ${formatShortDayMonth(cursorKey)}`;
      if (cursorKey === addDaysToDateKey(todayKey, -1)) {
        return `Ayer · ${formatShortDayMonth(cursorKey)}`;
      }
      const date = new Date(`${cursorKey}T12:00:00`);
      const formatted = date.toLocaleDateString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
    if (period === 'weekly') {
      return `${formatShortDayMonth(range.fromKey)} – ${formatShortDayMonth(range.toKey)}`;
    }
    const year = Number(range.fromKey.slice(0, 4));
    const monthIndex = Number(range.fromKey.slice(5, 7)) - 1;
    return `${MONTHS[monthIndex] ?? ''} ${year}`;
  }, [period, cursorKey, todayKey, range.fromKey, range.toKey]);

  const report = useMemo(
    () =>
      summarizePeriodReport(
        range.fromKey,
        range.toKey,
        {
          workouts: activity.snapshot.workouts,
          cardio: activity.snapshot.cardio,
          stepLogs: activity.snapshot.stepLogs,
          activeDays: activity.activeDays,
          basalDailyKcal: activity.bmrKcal,
        },
        todayKey,
      ),
    [
      range.fromKey,
      range.toKey,
      activity.snapshot,
      activity.activeDays,
      activity.bmrKcal,
      todayKey,
    ],
  );

  const chartData = useMemo(() => {
    const includeBasal = report.basalDailyKcal > 0;
    if (period === 'weekly') {
      return report.dailyPoints.map((point, index) => ({
        label: WEEKDAY_SHORT[index] ?? '',
        value: includeBasal ? point.totalExpenditureKcal : point.totalCaloriesKcal,
      }));
    }
    if (period === 'monthly') {
      return groupDailyPointsByWeek(report.dailyPoints).map((bucket) => ({
        label: bucket.label,
        value: includeBasal ? bucket.totalExpenditureKcal : bucket.totalCaloriesKcal,
      }));
    }
    return [];
  }, [period, report.dailyPoints, report.basalDailyKcal]);

  const cardioTotals = useMemo(
    () =>
      totalCardioByDiscipline(
        activity.snapshot.cardio.filter(
          (item) => item.dateKey >= range.fromKey && item.dateKey <= range.toKey,
        ),
      ),
    [activity.snapshot.cardio, range.fromKey, range.toKey],
  );

  const dayWorkouts = useMemo(
    () => activity.snapshot.workouts.filter((w) => w.dateKey === cursorKey),
    [activity.snapshot.workouts, cursorKey],
  );

  const dayCardio = useMemo(
    () => activity.snapshot.cardio.filter((c) => c.dateKey === cursorKey),
    [activity.snapshot.cardio, cursorKey],
  );

  const dayStepLog = useMemo(
    () => activity.snapshot.stepLogs.find((s) => s.date === cursorKey) ?? null,
    [activity.snapshot.stepLogs, cursorKey],
  );

  const dailyBreakdown = useMemo(
    () =>
      [...report.dailyPoints]
        .filter((d) => d.dateKey <= todayKey)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [report.dailyPoints, todayKey],
  );

  const previous = useCallback(() => {
    setCursorKey((prev) => {
      if (period === 'daily') return addDaysToDateKey(prev, -1);
      if (period === 'weekly') return addDaysToDateKey(prev, -7);
      return shiftMonthDateKey(prev, -1);
    });
  }, [period]);

  const next = useCallback(() => {
    if (isCurrentPeriod) return;
    setCursorKey((prev) => {
      if (period === 'daily') {
        const candidate = addDaysToDateKey(prev, 1);
        return candidate > todayKey ? todayKey : candidate;
      }
      if (period === 'weekly') {
        const candidate = addDaysToDateKey(prev, 7);
        return candidate > todayKey ? todayKey : candidate;
      }
      const candidate = shiftMonthDateKey(prev, 1);
      return candidate > startOfMonthDateKey(todayKey) ? todayKey : candidate;
    });
  }, [period, isCurrentPeriod, todayKey]);

  const goToCurrent = useCallback(() => {
    setCursorKey(todayKey);
  }, [todayKey]);

  const jumpToDay = useCallback((dateKey: string) => {
    setCursorKey(dateKey);
    setPeriod('daily');
  }, []);

  return {
    period,
    setPeriod,
    periodLabel,
    isCurrentPeriod,
    report,
    chartData,
    cardioTotals,
    dayWorkouts,
    dayCardio,
    dayStepLog,
    dailyBreakdown,
    weightUnit: activity.weightUnit,
    distanceUnit: activity.distanceUnit,
    dailyStepGoal: activity.dailyStepGoal,
    previous,
    next,
    goToCurrent,
    jumpToDay,
    openWorkout: (id: string) => router.push({ pathname: '/workout/[id]', params: { id } }),
    openCardio: (id: string) => router.push({ pathname: '/cardio/[id]', params: { id } }),
    goBack: () => router.back(),
  };
}

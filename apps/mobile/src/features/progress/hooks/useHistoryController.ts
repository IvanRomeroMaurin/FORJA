import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { addDaysToDateKey, startOfWeekDateKey, summarizePeriodReport } from '@forja/domain';
import { buildMonthCells } from './calendar-cells';
import { useActivitySnapshot } from './useActivitySnapshot';

export type HistoryMode = 'week' | 'month';

export interface DayMarkers {
  workout: boolean;
  cardio: boolean;
  goalReached: boolean;
}

export interface HistoryEntry {
  kind: 'WORKOUT' | 'CARDIO';
  id: string;
  title: string;
  durationSeconds: number;
  volumeKg: number | null;
  distanceKm: number | null;
  pending: boolean;
}

export function useHistoryController() {
  const router = useRouter();
  const activity = useActivitySnapshot();
  const [mode, setMode] = useState<HistoryMode>('week');
  const [anchor, setAnchor] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const anchorKey = anchor ?? activity.todayKey;
  const selectedKey = selected ?? activity.todayKey;
  const [year, month] = anchorKey.split('-').map(Number) as [number, number];

  const cells = useMemo(() => {
    if (mode === 'week') {
      const start = startOfWeekDateKey(anchorKey);
      return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(start, i));
    }
    return buildMonthCells(year, month - 1);
  }, [mode, anchorKey, year, month]);

  const markers = useMemo(() => {
    const map = new Map<string, DayMarkers>();
    const get = (key: string) => {
      const existing = map.get(key) ?? { workout: false, cardio: false, goalReached: false };
      map.set(key, existing);
      return existing;
    };
    for (const w of activity.snapshot.workouts) get(w.dateKey).workout = true;
    for (const c of activity.snapshot.cardio) get(c.dateKey).cardio = true;
    for (const s of activity.snapshot.stepLogs) {
      if (s.steps >= activity.dailyStepGoal) get(s.date).goalReached = true;
    }
    return map;
  }, [activity.snapshot, activity.dailyStepGoal]);

  const entries = useMemo<HistoryEntry[]>(() => {
    const workouts: HistoryEntry[] = activity.snapshot.workouts
      .filter((w) => w.dateKey === selectedKey)
      .map((w) => ({
        kind: 'WORKOUT',
        id: w.id,
        title: w.title,
        durationSeconds: w.durationMinutes * 60,
        volumeKg: w.volumeKg,
        distanceKm: null,
        pending: w.syncStatus === 'PENDING',
      }));
    const cardio: HistoryEntry[] = activity.snapshot.cardio
      .filter((c) => c.dateKey === selectedKey)
      .map((c) => ({
        kind: 'CARDIO',
        id: c.id,
        title: c.discipline,
        durationSeconds: c.durationSeconds,
        volumeKg: null,
        distanceKm: c.distanceKm,
        pending: c.syncStatus === 'PENDING',
      }));
    return [...workouts, ...cardio];
  }, [activity.snapshot, selectedKey]);

  const stepsOfSelected =
    activity.snapshot.stepLogs.find((s) => s.date === selectedKey)?.steps ?? null;

  const selectedDayReport = useMemo(
    () =>
      summarizePeriodReport(
        selectedKey,
        selectedKey,
        {
          workouts: activity.snapshot.workouts,
          cardio: activity.snapshot.cardio,
          stepLogs: activity.snapshot.stepLogs,
          basalDailyKcal: activity.bmrKcal,
        },
        activity.todayKey,
      ),
    [activity.snapshot, activity.bmrKcal, activity.todayKey, selectedKey],
  );

  const shift = (direction: -1 | 1) => {
    if (mode === 'week') {
      setAnchor(addDaysToDateKey(anchorKey, 7 * direction));
    } else {
      const next = new Date(Date.UTC(year, month - 1 + direction, 1));
      setAnchor(next.toISOString().slice(0, 10));
    }
  };

  return {
    mode,
    cells,
    markers,
    entries,
    stepsOfSelected,
    selectedDayReport,
    selectedKey,
    todayKey: activity.todayKey,
    anchorKey,
    year,
    month,
    dailyStepGoal: activity.dailyStepGoal,
    weightUnit: activity.weightUnit,
    distanceUnit: activity.distanceUnit,
    setMode,
    select: setSelected,
    previous: () => shift(-1),
    next: () => shift(1),
    openEntry: (entry: HistoryEntry) =>
      entry.kind === 'WORKOUT'
        ? router.push({ pathname: '/workout/[id]', params: { id: entry.id } })
        : router.push({ pathname: '/cardio/[id]', params: { id: entry.id } }),
  };
}

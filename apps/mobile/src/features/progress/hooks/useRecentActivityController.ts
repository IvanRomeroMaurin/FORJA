import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useActivitySnapshot } from './useActivitySnapshot';

export interface RecentItem {
  kind: 'WORKOUT' | 'CARDIO';
  id: string;
  title: string;
  dateKey: string;
  durationSeconds: number;
  volumeKg: number | null;
  distanceKm: number | null;
  pending: boolean;
}

/** Últimas sesiones de gym y cardio mezcladas, de la más reciente a la más vieja. */
export function useRecentActivityController(limit: number) {
  const router = useRouter();
  const activity = useActivitySnapshot();

  const items = useMemo<RecentItem[]>(() => {
    const workouts: RecentItem[] = activity.snapshot.workouts.map((w) => ({
      kind: 'WORKOUT',
      id: w.id,
      title: w.title,
      dateKey: w.dateKey,
      durationSeconds: w.durationMinutes * 60,
      volumeKg: w.volumeKg,
      distanceKm: null,
      pending: w.syncStatus === 'PENDING',
    }));
    const cardio: RecentItem[] = activity.snapshot.cardio.map((c) => ({
      kind: 'CARDIO',
      id: c.id,
      title: c.discipline,
      dateKey: c.dateKey,
      durationSeconds: c.durationSeconds,
      volumeKg: null,
      distanceKm: c.distanceKm,
      pending: c.syncStatus === 'PENDING',
    }));
    return [...workouts, ...cardio]
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || b.id.localeCompare(a.id))
      .slice(0, limit);
  }, [activity.snapshot, limit]);

  return {
    items,
    weightUnit: activity.weightUnit,
    distanceUnit: activity.distanceUnit,
    openEntry: (item: RecentItem) =>
      item.kind === 'WORKOUT'
        ? router.push({ pathname: '/workout/[id]', params: { id: item.id } })
        : router.push({ pathname: '/cardio/[id]', params: { id: item.id } }),
    openHistory: () => router.push('/(tabs)/history'),
  };
}

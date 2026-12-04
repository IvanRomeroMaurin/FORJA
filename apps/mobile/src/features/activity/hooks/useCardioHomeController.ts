import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { getActiveCardioSessionLocal, listCompletedCardioLocal } from '../data/activity.local';
import type { LocalCardioSessionRecord } from '../data/activity.types';
import { useActivityProfile } from './useActivityProfile';

export function useCardioHomeController() {
  const router = useRouter();
  const { userId, distanceUnit } = useActivityProfile();
  const [active, setActive] = useState<LocalCardioSessionRecord | null>(null);
  const [recent, setRecent] = useState<LocalCardioSessionRecord[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!userId) {
        return;
      }
      let cancelled = false;
      void (async () => {
        const [inProgress, completed] = await Promise.all([
          getActiveCardioSessionLocal(userId),
          listCompletedCardioLocal(userId, 5),
        ]);
        if (!cancelled) {
          setActive(inProgress);
          setRecent(completed);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [userId]),
  );

  return {
    active,
    recent,
    distanceUnit,
    startLive: () => router.push('/cardio/live'),
    startManual: () => router.push('/cardio/new'),
    openSession: (id: string) => router.push({ pathname: '/cardio/[id]', params: { id } }),
  };
}

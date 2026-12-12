import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { calculateAgeYears, calculateBmrKcal } from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import { profileRemote } from '@/features/profile';

export function useProgressProfile() {
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });
  const profile = overviewQuery.data?.profile ?? null;
  const preferences = overviewQuery.data?.preferences;

  const bmrKcal = useMemo(() => {
    if (!profile || profile.currentWeightKg === null) {
      return null;
    }
    const ageYears = calculateAgeYears(profile.birthDate, new Date());
    return calculateBmrKcal({
      weightKg: profile.currentWeightKg,
      heightCm: profile.heightCm,
      ageYears,
      biologicalSex: profile.biologicalSex,
    });
  }, [profile]);

  return {
    userId,
    bmrKcal,
    dailyStepGoal: preferences?.dailyStepGoal ?? 8000,
    weightUnit: (preferences?.weightUnit ?? 'kg') as 'kg' | 'lb',
    distanceUnit: (preferences?.distanceUnit ?? 'km') as 'km' | 'mi',
  };
}

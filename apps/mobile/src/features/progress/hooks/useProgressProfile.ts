import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth';
import { profileRemote } from '@/features/profile';

export function useProgressProfile() {
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });
  const preferences = overviewQuery.data?.preferences;
  return {
    userId,
    dailyStepGoal: preferences?.dailyStepGoal ?? 8000,
    weightUnit: (preferences?.weightUnit ?? 'kg') as 'kg' | 'lb',
    distanceUnit: (preferences?.distanceUnit ?? 'km') as 'km' | 'mi',
  };
}

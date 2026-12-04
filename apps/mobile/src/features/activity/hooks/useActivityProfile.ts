import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth';
import { profileRemote } from '@/features/profile';
import type { StepsBiometrics } from '../data/activity.types';
import type { DistanceUnit } from './activity-format';

/**
 * Perfil y preferencias que necesitan pasos y cardio. Comparte la query `['profile','overview']`
 * con el resto de la app: sin red usa lo cacheado y, si no hay nada, las estimaciones locales
 * quedan en 0 hasta que el servidor responda al sincronizar.
 */
export function useActivityProfile() {
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });

  const profile = overviewQuery.data?.profile ?? null;
  const biometrics: StepsBiometrics | null = profile
    ? {
        heightCm: profile.heightCm,
        biologicalSex: profile.biologicalSex,
        weightKg: profile.currentWeightKg,
      }
    : null;

  return {
    userId,
    biometrics,
    bodyWeightKg: profile?.currentWeightKg ?? null,
    distanceUnit: (overviewQuery.data?.preferences.distanceUnit ?? 'km') as DistanceUnit,
    dailyStepGoal: overviewQuery.data?.preferences.dailyStepGoal ?? 8000,
  };
}

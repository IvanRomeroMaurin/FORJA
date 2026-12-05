import { useMemo } from 'react';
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
  const heightCm = profile?.heightCm ?? null;
  const biologicalSex = profile?.biologicalSex ?? null;
  const weightKg = profile?.currentWeightKg ?? null;

  // Referencia estable: evita reiniciar `useFocusEffect` y el sensor de pasos en vivo en cada render.
  const biometrics: StepsBiometrics | null = useMemo(
    () =>
      heightCm !== null && biologicalSex !== null
        ? {
            heightCm,
            biologicalSex,
            weightKg,
          }
        : null,
    [heightCm, biologicalSex, weightKg],
  );

  return {
    userId,
    biometrics,
    bodyWeightKg: weightKg,
    distanceUnit: (overviewQuery.data?.preferences.distanceUnit ?? 'km') as DistanceUnit,
    dailyStepGoal: overviewQuery.data?.preferences.dailyStepGoal ?? 8000,
  };
}

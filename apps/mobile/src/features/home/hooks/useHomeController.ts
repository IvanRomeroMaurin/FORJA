import { useRouter } from 'expo-router';
import { CARDIO_DISCIPLINES, estimateOneRepMax } from '@forja/domain';
import { useAuthStore } from '@/features/auth';

export function useHomeController() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  return {
    userEmail: user?.email ?? null,
    cardioDisciplinesCount: CARDIO_DISCIPLINES.length,
    sampleOneRepMaxKg: estimateOneRepMax(100, 5),
    openRoutines: () => router.push('/routines'),
    openExercises: () => router.push('/exercises'),
    openProfile: () => router.push('/profile'),
  };
}

import { estimateCaloriesKcalFromSteps, estimateDistanceKmFromSteps } from '@forja/domain';
import type { StepsBiometrics } from '../data/activity.types';

/** Estimación local con la biometría cacheada; sin ella queda en 0 hasta que el servidor responda. */
export function estimateStepMetrics(
  steps: number,
  biometrics: StepsBiometrics | null,
): { distanceKm: number; estimatedCaloriesKcal: number } {
  if (!biometrics) {
    return { distanceKm: 0, estimatedCaloriesKcal: 0 };
  }
  const distanceKm = estimateDistanceKmFromSteps({
    steps,
    heightCm: biometrics.heightCm,
    biologicalSex: biometrics.biologicalSex,
  });
  const estimatedCaloriesKcal =
    biometrics.weightKg && biometrics.weightKg > 0
      ? estimateCaloriesKcalFromSteps({
          steps,
          heightCm: biometrics.heightCm,
          biologicalSex: biometrics.biologicalSex,
          weightKg: biometrics.weightKg,
        })
      : 0;
  return { distanceKm, estimatedCaloriesKcal };
}

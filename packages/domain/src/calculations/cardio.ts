import type { CardioDiscipline } from '../enums/training.enums';
import {
  calculateCardioCaloriesKcal,
  calculateCardioPaceMinPerKm,
  calculateCardioSpeedKmh,
} from './metabolic';

export interface CardioMetricsInput {
  discipline: CardioDiscipline;
  durationSeconds: number;
  distanceKm?: number | null;
  rpe?: number | null;
  /** Peso del snapshot biométrico; sin peso no se estiman calorías (0), igual que en musculación. */
  weightKg?: number | null;
}

export interface CardioMetrics {
  paceMinPerKm: number | null;
  speedKmh: number | null;
  estimatedCaloriesKcal: number;
}

/**
 * Métricas derivadas de una sesión de cardio. Una sola implementación para que el modo
 * offline del teléfono y el servidor produzcan exactamente los mismos números.
 */
export function computeCardioMetrics(input: CardioMetricsInput): CardioMetrics {
  const durationMinutes = input.durationSeconds / 60;
  const distanceKm = input.distanceKm ?? null;
  const hasDistance = distanceKm !== null && distanceKm > 0;

  return {
    paceMinPerKm: hasDistance ? calculateCardioPaceMinPerKm(distanceKm, durationMinutes) : null,
    speedKmh: hasDistance ? calculateCardioSpeedKmh(distanceKm, durationMinutes) : null,
    estimatedCaloriesKcal:
      input.weightKg && input.weightKg > 0
        ? calculateCardioCaloriesKcal({
            discipline: input.discipline,
            weightKg: input.weightKg,
            durationMinutes,
            rpe: input.rpe ?? null,
          })
        : 0,
  };
}

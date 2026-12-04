import type { SetType } from '../enums/training.enums';

export interface StrengthSetMetricsInput {
  weightKg: number;
  reps: number;
  setType: SetType;
}

/**
 * Estima el 1RM (repetición máxima) usando la fórmula de Epley.
 * Para 1 repetición devuelve el peso exacto sin aplicar factor multiplicador.
 */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg < 0) {
    throw new RangeError('El peso levantado no puede ser negativo.');
  }
  if (!Number.isInteger(reps) || reps < 1) {
    throw new RangeError('Las repeticiones deben ser un entero mayor o igual a 1.');
  }
  if (reps === 1) {
    return Math.round(weightKg * 100) / 100;
  }
  return Math.round(weightKg * (1 + reps / 30) * 100) / 100;
}

/**
 * Calcula el volumen efectivo de una serie (kg * reps).
 * Las series de CALENTAMIENTO retornan 0 para no contaminar estadísticas ni PRs.
 */
export function calculateEffectiveSetVolume(set: StrengthSetMetricsInput): number {
  if (set.weightKg < 0 || set.reps < 0) {
    throw new RangeError('Peso y repeticiones deben ser mayores o iguales a 0.');
  }
  if (set.setType === 'CALENTAMIENTO') {
    return 0;
  }
  return Math.round(set.weightKg * set.reps * 100) / 100;
}

export interface SessionSetVolumeInput extends StrengthSetMetricsInput {
  completed: boolean;
}

/**
 * Suma el volumen efectivo total (kg) de todas las series completadas de una sesión,
 * excluyendo automáticamente las series de CALENTAMIENTO.
 */
export function calculateSessionEffectiveVolume(sets: readonly SessionSetVolumeInput[]): number {
  let total = 0;
  for (const set of sets) {
    if (!set.completed) {
      continue;
    }
    total += calculateEffectiveSetVolume(set);
  }
  return Math.round(total * 100) / 100;
}

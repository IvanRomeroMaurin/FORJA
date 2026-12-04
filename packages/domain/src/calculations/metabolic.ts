import type { ActivityLevel, BiologicalSex, CardioDiscipline } from '../enums/training.enums';

export interface BmrInput {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  biologicalSex: BiologicalSex;
}

export interface DailyExpenditureInput extends BmrInput {
  activityLevel: ActivityLevel;
}

export interface StrengthCaloriesInput {
  weightKg: number;
  durationMinutes: number;
  rpe?: number | null;
}

export interface CardioCaloriesInput {
  discipline: CardioDiscipline;
  weightKg: number;
  durationMinutes: number;
  rpe?: number | null;
}

export interface StepsDistanceInput {
  steps: number;
  heightCm: number;
  biologicalSex: BiologicalSex;
}

export interface StepsCaloriesInput extends StepsDistanceInput {
  weightKg: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARIO: 1.2,
  MODERADO: 1.55,
  ACTIVO: 1.725,
};

const CARDIO_METS: Record<CardioDiscipline, { light: number; moderate: number; vigorous: number }> =
  {
    CAMINATA: { light: 2.8, moderate: 3.5, vigorous: 4.5 },
    TROTE: { light: 6.5, moderate: 8.0, vigorous: 9.8 },
    SPRINT: { light: 9.5, moderate: 11.5, vigorous: 13.5 },
    CICLISMO: { light: 4.5, moderate: 6.8, vigorous: 9.5 },
    NATACION: { light: 5.0, moderate: 7.0, vigorous: 9.8 },
  };

const STRIDE_HEIGHT_FACTOR: Record<BiologicalSex, number> = {
  MASCULINO: 0.415,
  FEMENINO: 0.413,
};

function assertPositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} debe ser un número positivo.`);
  }
}

function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} no puede ser negativo.`);
  }
}

function resolveIntensityBand(rpe?: number | null): 'light' | 'moderate' | 'vigorous' {
  if (rpe === undefined || rpe === null) {
    return 'moderate';
  }
  if (!Number.isInteger(rpe) || rpe < 1 || rpe > 10) {
    throw new RangeError('El RPE debe ser un entero entre 1 y 10.');
  }
  if (rpe <= 4) {
    return 'light';
  }
  if (rpe <= 7) {
    return 'moderate';
  }
  return 'vigorous';
}

/**
 * Calcula la Tasa Metabólica Basal (TMB) diaria en kcal mediante Mifflin-St Jeor.
 */
export function calculateBmrKcal(input: BmrInput): number {
  assertPositive(input.weightKg, 'El peso corporal');
  assertPositive(input.heightCm, 'La altura');
  assertNonNegative(input.ageYears, 'La edad');

  const sexOffset = input.biologicalSex === 'MASCULINO' ? 5 : -161;
  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.ageYears + sexOffset;
  return Math.max(0, Math.round(bmr));
}

/**
 * Estima el gasto calórico diario basal + actividad cotidiana (TDEE) en kcal.
 */
export function calculateDailyExpenditureKcal(input: DailyExpenditureInput): number {
  const bmr = calculateBmrKcal(input);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[input.activityLevel]);
}

/**
 * Devuelve el valor MET para musculación según RPE (Compendium of Physical Activities):
 * RPE 1-4 → 3.5 (ligero), RPE 5-7 o sin RPE → 5.0 (moderado), RPE 8-10 → 6.0 (vigoroso).
 */
export function resolveStrengthMet(rpe?: number | null): number {
  const band = resolveIntensityBand(rpe);
  if (band === 'light') {
    return 3.5;
  }
  if (band === 'vigorous') {
    return 6.0;
  }
  return 5.0;
}

/**
 * Calcula calorías estimadas en una sesión de musculación:
 * `kcal = MET × pesoKg × (duracionMin / 60)`.
 */
export function calculateStrengthCaloriesKcal(input: StrengthCaloriesInput): number {
  assertPositive(input.weightKg, 'El peso corporal');
  assertNonNegative(input.durationMinutes, 'La duración');

  const met = resolveStrengthMet(input.rpe);
  return Math.round(met * input.weightKg * (input.durationMinutes / 60));
}

/**
 * Resuelve el MET de una disciplina de cardio según intensidad percibida (RPE).
 */
export function resolveCardioMet(discipline: CardioDiscipline, rpe?: number | null): number {
  const band = resolveIntensityBand(rpe);
  return CARDIO_METS[discipline][band];
}

/**
 * Calcula calorías estimadas en una sesión de cardio:
 * `kcal = MET(disciplina, RPE) × pesoKg × (duracionMin / 60)`.
 */
export function calculateCardioCaloriesKcal(input: CardioCaloriesInput): number {
  assertPositive(input.weightKg, 'El peso corporal');
  assertNonNegative(input.durationMinutes, 'La duración');

  const met = resolveCardioMet(input.discipline, input.rpe);
  return Math.round(met * input.weightKg * (input.durationMinutes / 60));
}

/**
 * Calcula velocidad promedio en km/h.
 */
export function calculateCardioSpeedKmh(distanceKm: number, durationMinutes: number): number {
  assertNonNegative(distanceKm, 'La distancia');
  assertPositive(durationMinutes, 'La duración');
  return Math.round((distanceKm / (durationMinutes / 60)) * 100) / 100;
}

/**
 * Calcula ritmo promedio (min/km). Retorna `null` si la distancia es 0.
 */
export function calculateCardioPaceMinPerKm(
  distanceKm: number,
  durationMinutes: number,
): number | null {
  assertNonNegative(distanceKm, 'La distancia');
  assertNonNegative(durationMinutes, 'La duración');
  if (distanceKm === 0) {
    return null;
  }
  return Math.round((durationMinutes / distanceKm) * 100) / 100;
}

/**
 * Estima la distancia recorrida en km a partir de pasos diarios, altura y sexo biológico.
 */
export function estimateDistanceKmFromSteps(input: StepsDistanceInput): number {
  if (!Number.isInteger(input.steps) || input.steps < 0) {
    throw new RangeError('Los pasos deben ser un entero mayor o igual a 0.');
  }
  assertPositive(input.heightCm, 'La altura');

  const strideMeters = (input.heightCm * STRIDE_HEIGHT_FACTOR[input.biologicalSex]) / 100;
  return Math.round(((input.steps * strideMeters) / 1000) * 100) / 100;
}

/**
 * Estima las calorías quemadas por pasos diarios combinando distancia estimada y peso corporal.
 */
export function estimateCaloriesKcalFromSteps(input: StepsCaloriesInput): number {
  assertPositive(input.weightKg, 'El peso corporal');
  const distanceKm = estimateDistanceKmFromSteps(input);
  return Math.round(0.57 * input.weightKg * distanceKm);
}

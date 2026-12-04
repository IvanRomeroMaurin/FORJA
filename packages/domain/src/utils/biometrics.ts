import type { DistanceUnit, WeightUnit } from '../enums/training.enums';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const MIN_USER_AGE_YEARS = 13;
export const MIN_BIRTH_YEAR = 1900;

export const HEIGHT_CM_MIN = 100;
export const HEIGHT_CM_MAX = 250;

export const BODY_WEIGHT_KG_MIN = 25;
export const BODY_WEIGHT_KG_MAX = 300;

export const DAILY_STEP_GOAL_MIN = 1000;
export const DAILY_STEP_GOAL_MAX = 50000;
export const DAILY_STEP_GOAL_DEFAULT = 8000;

export const WEEKLY_WORKOUT_DAYS_GOAL_MIN = 1;
export const WEEKLY_WORKOUT_DAYS_GOAL_MAX = 7;
export const WEEKLY_WORKOUT_DAYS_GOAL_DEFAULT = 4;

export const DEFAULT_WEIGHT_UNIT: WeightUnit = 'kg';
export const DEFAULT_DISTANCE_UNIT: DistanceUnit = 'km';

const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Valida que una cadena tenga formato `YYYY-MM-DD`, corresponda a una fecha
 * calendario real (rechaza por ej. `2024-02-30`) y sea >= 1900-01-01.
 */
export function isValidCalendarDate(dateIso: string): boolean {
  const match = CALENDAR_DATE_REGEX.exec(dateIso);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < MIN_BIRTH_YEAR || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/**
 * Calcula la edad cumplida en años a partir de una fecha de nacimiento `YYYY-MM-DD`
 * y una fecha de referencia explícita (función determinista y pura).
 */
export function calculateAgeYears(birthDateIso: string, referenceDate: Date): number {
  if (!isValidCalendarDate(birthDateIso)) {
    throw new RangeError(`Fecha de nacimiento inválida: ${birthDateIso}`);
  }
  if (Number.isNaN(referenceDate.getTime())) {
    throw new RangeError('La fecha de referencia debe ser una fecha válida.');
  }

  const [yearStr, monthStr, dayStr] = birthDateIso.split('-');
  const birthYear = Number(yearStr);
  const birthMonth = Number(monthStr);
  const birthDay = Number(dayStr);

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  let age = refYear - birthYear;
  if (refMonth < birthMonth || (refMonth === birthMonth && refDay < birthDay)) {
    age -= 1;
  }

  if (age < 0) {
    throw new RangeError('La fecha de nacimiento no puede estar en el futuro.');
  }

  return age;
}

import { addDaysToDateKey } from '@forja/domain';
import { toLocalDateKey } from '../../../shared/lib/format';

export const WORKOUT_DURATION_PRESETS = [30, 45, 60, 75, 90] as const;
export const MAX_WORKOUT_DURATION_MINUTES = 600;

export interface ResolveWorkoutTimingInput {
  dateKey: string;
  durationMinutesText: string;
  anchorFinishedAt?: string | null;
  now?: Date;
}

export interface ResolvedWorkoutTiming {
  startedAt: string;
  finishedAt: string;
  durationMinutes: number;
}

function isValidDateKey(raw: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const candidate = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    Number.isNaN(candidate.getTime()) ||
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Resuelve `startedAt` y `finishedAt` a partir de la fecha local (`AAAA-MM-DD`) y la duración
 * real en minutos, garantizando que el entrenamiento quede asignado al día elegido y que tanto
 * el cálculo local como el servidor deriven exactamente la misma duración y calorías.
 */
export function resolveWorkoutTiming(
  input: ResolveWorkoutTimingInput,
): { result: ResolvedWorkoutTiming } | { error: string } {
  const now = input.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  const parsedDate = isValidDateKey(input.dateKey);
  if (!parsedDate) {
    return { error: 'Ingresá una fecha válida (AAAA-MM-DD).' };
  }

  const normalizedDateKey = input.dateKey.trim();
  if (normalizedDateKey > todayKey) {
    return { error: 'La fecha no puede estar en el futuro.' };
  }

  const durationMinutes = Number(input.durationMinutesText.trim());
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > MAX_WORKOUT_DURATION_MINUTES
  ) {
    return {
      error: `La duración debe ser un número entero entre 1 y ${MAX_WORKOUT_DURATION_MINUTES} minutos.`,
    };
  }

  let finishedDate: Date;
  const anchor = input.anchorFinishedAt ? new Date(input.anchorFinishedAt) : null;
  const anchorValid = anchor !== null && !Number.isNaN(anchor.getTime());

  if (anchorValid && toLocalDateKey(anchor) === normalizedDateKey) {
    finishedDate = anchor;
  } else if (normalizedDateKey === todayKey) {
    finishedDate = now;
  } else {
    // Para días pasados sin hora previa, fijamos las 19:00 locales para que inicio y fin caigan
    // en la misma fecha calendario aunque el entrenamiento dure varias horas.
    const hour = anchorValid ? anchor.getHours() : 19;
    const minute = anchorValid ? anchor.getMinutes() : 0;
    finishedDate = new Date(
      parsedDate.year,
      parsedDate.month - 1,
      parsedDate.day,
      hour,
      minute,
      0,
      0,
    );
  }

  const startedDate = new Date(finishedDate.getTime() - durationMinutes * 60_000);

  return {
    result: {
      startedAt: startedDate.toISOString(),
      finishedAt: finishedDate.toISOString(),
      durationMinutes,
    },
  };
}

export function getQuickWorkoutDateOptions(now: Date = new Date()): readonly {
  label: string;
  dateKey: string;
}[] {
  const todayKey = toLocalDateKey(now);
  return [
    { label: 'Hoy', dateKey: todayKey },
    { label: 'Ayer', dateKey: addDaysToDateKey(todayKey, -1) },
  ];
}

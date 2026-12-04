import { type StepSource, addDaysToDateKey } from '@forja/domain';

export const STEP_SYNC_WINDOW_DAYS = 7;

/**
 * Qué hacer cuando el sensor del dispositivo informa pasos de un día y ya hay un registro local.
 * El sensor gana si el registro actual ya venía de una fuente automática o si supera la carga
 * manual; no pisamos una carga manual más alta porque el usuario pudo haber sumado pasos extra.
 */
export function shouldAdoptHealthSteps(
  local: { steps: number; source: StepSource } | null,
  sensorSteps: number,
): boolean {
  if (local === null) {
    return sensorSteps > 0;
  }
  if (sensorSteps === local.steps) {
    return false;
  }
  return local.source !== 'MANUAL' || sensorSteps > local.steps;
}

/** Devuelve las últimas `days` fechas locales `YYYY-MM-DD` terminando en `today`, ordenadas de más vieja a más nueva. */
export function recentStepDates(today: string, days = STEP_SYNC_WINDOW_DAYS): string[] {
  const safeDays = Math.max(1, Math.floor(days));
  const dates: string[] = [];
  for (let offset = safeDays - 1; offset >= 0; offset -= 1) {
    dates.push(addDaysToDateKey(today, -offset));
  }
  return dates;
}

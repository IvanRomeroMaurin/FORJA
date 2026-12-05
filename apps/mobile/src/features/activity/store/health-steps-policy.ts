import { type StepSource, addDaysToDateKey } from '@forja/domain';

export const STEP_SYNC_WINDOW_DAYS = 7;

/**
 * Qué hacer cuando el sensor del dispositivo informa pasos de un día y ya hay un registro local.
 * Es estrictamente monotónico: el sensor solo actualiza cuando trae MÁS pasos que lo guardado,
 * así no pisa cargas manuales más altas ni retrocede pasos ya capturados en vivo antes de que
 * `LocalRecordingClient` vuelque su último lote.
 */
export function shouldAdoptHealthSteps(
  local: { steps: number; source: StepSource } | null,
  sensorSteps: number,
): boolean {
  if (local === null) {
    return sensorSteps > 0;
  }
  return sensorSteps > local.steps;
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

/** `mm:ss`, o `h:mm:ss` desde la primera hora. */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Ritmo en minutos decimales (5.5) → `5:30`. Devuelve `—` sin dato. */
export function formatPace(minPerUnit: number | null): string {
  if (minPerUnit === null || !Number.isFinite(minPerUnit) || minPerUnit <= 0) {
    return '—';
  }
  let minutes = Math.floor(minPerUnit);
  let seconds = Math.round((minPerUnit - minutes) * 60);
  if (seconds === 60) {
    minutes += 1;
    seconds = 0;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Fecha local `YYYY-MM-DD` (los pasos son por día calendario del usuario, no UTC). */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parsea decimales con coma o punto; `null` si está vacío o no es un número finito. */
export function parseDecimalInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (normalized === '') {
    return null;
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

import { type CardioDiscipline, kmToMi, miToKm } from '@forja/domain';

export const DISCIPLINE_LABEL: Record<CardioDiscipline, string> = {
  CAMINATA: 'Caminata',
  TROTE: 'Trote',
  SPRINT: 'Sprint',
  CICLISMO: 'Ciclismo',
  NATACION: 'Natación',
};

export const DISCIPLINE_ORDER: readonly CardioDiscipline[] = [
  'CAMINATA',
  'TROTE',
  'SPRINT',
  'CICLISMO',
  'NATACION',
];

export type DistanceUnit = 'km' | 'mi';

export function distanceToDisplay(km: number | null, unit: DistanceUnit): number | null {
  if (km === null) {
    return null;
  }
  return unit === 'mi' ? kmToMi(km) : Math.round(km * 100) / 100;
}

export function distanceFromDisplay(value: number, unit: DistanceUnit): number {
  return unit === 'mi' ? miToKm(value) : value;
}

/** `5,25 km` / `3,26 mi`; `—` sin distancia. */
export function formatDistance(km: number | null, unit: DistanceUnit): string {
  const display = distanceToDisplay(km, unit);
  return display === null
    ? '—'
    : `${display.toLocaleString('es-AR', { maximumFractionDigits: 2 })} ${unit}`;
}

/** Ritmo por unidad de distancia del usuario (min/km o min/mi). */
export function paceForUnit(paceMinPerKm: number | null, unit: DistanceUnit): number | null {
  if (paceMinPerKm === null) {
    return null;
  }
  return unit === 'mi' ? paceMinPerKm * 1.609344 : paceMinPerKm;
}

export function speedForUnit(speedKmh: number | null, unit: DistanceUnit): number | null {
  if (speedKmh === null) {
    return null;
  }
  return unit === 'mi' ? speedKmh / 1.609344 : speedKmh;
}

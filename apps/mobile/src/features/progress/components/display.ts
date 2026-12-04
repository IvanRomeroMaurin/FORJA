import { type CardioDiscipline, kgToLb, kmToMi } from '@forja/domain';

export const CARDIO_LABEL: Record<CardioDiscipline, string> = {
  CAMINATA: 'Caminata',
  TROTE: 'Trote',
  SPRINT: 'Sprint',
  CICLISMO: 'Ciclismo',
  NATACION: 'Natación',
};

export function weightDisplay(kg: number, unit: 'kg' | 'lb'): string {
  const value = unit === 'lb' ? kgToLb(kg) : kg;
  return Math.round(value).toLocaleString('es-AR');
}

export function distanceDisplay(km: number, unit: 'km' | 'mi'): string {
  const value = unit === 'mi' ? kmToMi(km) : km;
  return value.toLocaleString('es-AR', { maximumFractionDigits: 1 });
}

export function durationLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

export function shortDate(dateKey: string): string {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
  });
}

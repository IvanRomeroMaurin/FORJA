import type { StepSource } from '@forja/domain';

/**
 * Punto de extensión para leer pasos de una fuente del sistema (Health Connect en Android).
 *
 * Health Connect no funciona en Expo Go: requiere un development build con el módulo nativo.
 * Hasta entonces el lector por defecto declara que no está disponible y la app usa carga manual,
 * sin importar módulos nativos que romperían el arranque en Expo Go.
 * Para activarlo, llamar `registerStepReader` con una implementación respaldada por el módulo nativo.
 */
export interface StepReader {
  readonly source: StepSource;
  isAvailable(): Promise<boolean>;
  /** Pasos acumulados del día local `YYYY-MM-DD`, o `null` si no hay permiso o dato. */
  readStepsForDate(date: string): Promise<number | null>;
}

export const unavailableStepReader: StepReader = {
  source: 'HEALTH_CONNECT',
  isAvailable: async () => false,
  readStepsForDate: async () => null,
};

let activeStepReader: StepReader = unavailableStepReader;

export function getStepReader(): StepReader {
  return activeStepReader;
}

export function registerStepReader(reader: StepReader): void {
  activeStepReader = reader;
}

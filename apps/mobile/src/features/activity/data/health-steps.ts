import type { StepSource } from '@forja/domain';
import { healthConnectStepReader } from './health-connect';

export type StepReaderStatus = 'UNAVAILABLE' | 'NEEDS_PERMISSION' | 'READY';

/** Fuente del sistema que entrega los pasos de un día (hoy, Health Connect en Android). */
export interface StepReader {
  readonly source: StepSource;
  getStatus(): Promise<StepReaderStatus>;
  /** Abre el diálogo de permisos del sistema; `true` si quedó concedido. */
  requestAccess(): Promise<boolean>;
  /** Pasos acumulados del día local `YYYY-MM-DD`, o `null` si no hay permiso o dato. */
  readStepsForDate(date: string): Promise<number | null>;
}

let activeStepReader: StepReader = healthConnectStepReader;

export function getStepReader(): StepReader {
  return activeStepReader;
}

export function registerStepReader(reader: StepReader): void {
  activeStepReader = reader;
}

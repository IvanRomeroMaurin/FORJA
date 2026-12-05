import type { StepSource } from '@forja/domain';
import { deviceStepReader } from './device-steps';

export type StepReaderStatus = 'UNAVAILABLE' | 'NEEDS_PERMISSION' | 'READY';

/** Fuente nativa del dispositivo que entrega los pasos de un día local. */
export interface StepReader {
  readonly source: StepSource;
  getStatus(): Promise<StepReaderStatus>;
  /** Pide el permiso del sistema y activa la grabación local; `true` si quedó listo. */
  requestAccess(): Promise<boolean>;
  /** Pasos acumulados del día local `YYYY-MM-DD`, o `null` si no hay permiso o dato. */
  readStepsForDate(date: string): Promise<number | null>;
  /** Escucha pasos en vivo desde el sensor de hardware mientras la pantalla está activa. */
  subscribeLiveSteps?(onDelta: (delta: number) => void): () => void;
}

let activeStepReader: StepReader = deviceStepReader;

export function getStepReader(): StepReader {
  return activeStepReader;
}

export function registerStepReader(reader: StepReader): void {
  activeStepReader = reader;
}

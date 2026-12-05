import { requireOptionalNativeModule } from 'expo';

export interface LiveStepsEvent {
  delta: number;
}

export interface LocalStepsNativeModule {
  isAvailable(): boolean;
  hasPermission(): boolean;
  startLiveSteps(): boolean;
  stopLiveSteps(): void;
  addListener(
    eventName: 'onLiveSteps',
    listener: (event: LiveStepsEvent) => void,
  ): {
    remove(): void;
  };
  subscribeAsync(): Promise<boolean>;
  readStepsForRangeAsync(startEpochMs: number, endEpochMs: number): Promise<number>;
}

/**
 * En Expo Go o iOS el módulo nativo no existe y `requireOptionalNativeModule` devuelve `null`,
 * permitiendo que la app arranque y caiga a carga manual sin romper.
 */
export function getLocalStepsNativeModule(): LocalStepsNativeModule | null {
  return requireOptionalNativeModule<LocalStepsNativeModule>('ForjaLocalSteps');
}

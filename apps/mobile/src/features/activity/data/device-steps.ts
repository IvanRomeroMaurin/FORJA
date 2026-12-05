import { PermissionsAndroid, Platform } from 'react-native';
import {
  type LocalStepsNativeModule,
  getLocalStepsNativeModule,
} from '../../../../modules/local-steps';
import type { StepReader } from './health-steps';

/**
 * Lector de pasos propio sobre Android (`LocalRecordingClient` + `TYPE_STEP_COUNTER` vía módulo Expo local).
 * Cuenta pasos en segundo plano usando el hardware del teléfono sin depender de Google Fit,
 * Samsung Health ni Health Connect. En Expo Go o iOS el módulo nativo no existe y se declara
 * no disponible para caer limpiamente a carga manual.
 */
let subscribedInSession = false;

async function ensureSubscribed(native: LocalStepsNativeModule): Promise<boolean> {
  if (subscribedInSession) {
    return true;
  }
  try {
    subscribedInSession = await native.subscribeAsync();
    return subscribedInSession;
  } catch {
    return false;
  }
}

function getLocalDayRangeMs(date: string, nowMs: number): { startMs: number; endMs: number } {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const startMs = new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
  const nextDayMs = new Date(year, month - 1, day + 1, 0, 0, 0, 0).getTime();
  return { startMs, endMs: Math.min(nextDayMs, nowMs) };
}

export const deviceStepReader: StepReader = {
  source: 'DEVICE_SENSOR',

  async getStatus() {
    if (Platform.OS !== 'android') {
      return 'UNAVAILABLE';
    }
    const native = getLocalStepsNativeModule();
    if (!native || !native.isAvailable()) {
      return 'UNAVAILABLE';
    }
    if (!native.hasPermission()) {
      return 'NEEDS_PERMISSION';
    }
    const ready = await ensureSubscribed(native);
    return ready ? 'READY' : 'UNAVAILABLE';
  },

  async requestAccess() {
    if (Platform.OS !== 'android') {
      return false;
    }
    const native = getLocalStepsNativeModule();
    if (!native || !native.isAvailable()) {
      return false;
    }
    if (!native.hasPermission()) {
      const permission = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
      if (permission) {
        const result = await PermissionsAndroid.request(permission, {
          title: 'Actividad física',
          message:
            'Forja usa el sensor de pasos de tu teléfono para contar tus pasos diarios automáticamente.',
          buttonPositive: 'Permitir',
          buttonNegative: 'Ahora no',
        });
        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          return false;
        }
      }
      if (!native.hasPermission()) {
        return false;
      }
    }
    return ensureSubscribed(native);
  },

  async readStepsForDate(date) {
    if (Platform.OS !== 'android') {
      return null;
    }
    const native = getLocalStepsNativeModule();
    if (!native || !native.isAvailable() || !native.hasPermission()) {
      return null;
    }
    if (!(await ensureSubscribed(native))) {
      return null;
    }
    const { startMs, endMs } = getLocalDayRangeMs(date, Date.now());
    if (endMs <= startMs) {
      return 0;
    }
    try {
      const steps = await native.readStepsForRangeAsync(startMs, endMs);
      return Math.max(0, Math.round(steps));
    } catch {
      return null;
    }
  },

  subscribeLiveSteps(onDelta) {
    if (Platform.OS !== 'android') {
      return () => undefined;
    }
    const native = getLocalStepsNativeModule();
    if (!native || !native.hasPermission()) {
      return () => undefined;
    }
    const subscription = native.addListener('onLiveSteps', (event) => {
      if (Number.isFinite(event.delta) && event.delta > 0) {
        onDelta(Math.round(event.delta));
      }
    });
    const started = native.startLiveSteps();
    if (!started) {
      subscription.remove();
      return () => undefined;
    }
    return () => {
      subscription.remove();
      native.stopLiveSteps();
    };
  },
};

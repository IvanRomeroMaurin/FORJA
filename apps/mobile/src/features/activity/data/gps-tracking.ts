import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { type GpsFix, MAX_ACCEPTED_ACCURACY_METERS } from '../store/gps-track';
import { applyGpsFixesToActiveSession } from './activity.local';

export const GPS_TASK_NAME = 'forja-cardio-gps';

type LocationTaskBody = { locations: Location.LocationObject[] };

/**
 * Latido de señal GPS separado del ancla de distancia: se actualiza ante cualquier fix preciso
 * aunque el usuario esté quieto, evitando falsos "GPS sin señal" al arrancar o en semáforos.
 */
let lastSignalTimestampMs: number | null = null;

function toGpsFix(location: Location.LocationObject): GpsFix {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracyMeters: location.coords.accuracy,
    timestampMs: location.timestamp,
  };
}

function recordGpsSignal(fixes: readonly GpsFix[]): void {
  const hasAccurateFix = fixes.some(
    (fix) => fix.accuracyMeters === null || fix.accuracyMeters <= MAX_ACCEPTED_ACCURACY_METERS,
  );
  if (hasAccurateFix) {
    lastSignalTimestampMs = Date.now();
  }
}

export function getLastGpsSignalMs(): number | null {
  return lastSignalTimestampMs;
}

export function resetGpsSignal(): void {
  lastSignalTimestampMs = null;
}

/**
 * Debe ejecutarse al cargar la app (módulo raíz), no dentro de un componente: cuando el sistema
 * reinicia el JS para entregar ubicaciones con la app cerrada, la tarea tiene que estar definida
 * antes de que se monte cualquier pantalla.
 */
export function registerActivityBackgroundTasks(): void {
  if (TaskManager.isTaskDefined(GPS_TASK_NAME)) {
    return;
  }
  TaskManager.defineTask<LocationTaskBody>(GPS_TASK_NAME, async ({ data, error }) => {
    if (error || !data?.locations) {
      return;
    }
    const fixes = data.locations.map(toGpsFix);
    recordGpsSignal(fixes);
    await applyGpsFixesToActiveSession(fixes);
  });
}

export type GpsStartResult = 'STARTED' | 'PERMISSION_DENIED' | 'UNAVAILABLE';

export async function requestGpsPermission(): Promise<GpsStartResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    return permission.granted ? 'STARTED' : 'PERMISSION_DENIED';
  } catch {
    return 'UNAVAILABLE';
  }
}

/**
 * Pedimos solo el permiso "mientras se usa la app": el seguimiento corre como servicio en primer
 * plano (con notificación fija) iniciado desde la app visible, y Android lo mantiene vivo con la
 * pantalla apagada sin exigir "permitir todo el tiempo".
 */
export async function startGpsTracking(): Promise<GpsStartResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return 'PERMISSION_DENIED';
    }
    if (await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME)) {
      return 'STARTED';
    }
    await Location.startLocationUpdatesAsync(GPS_TASK_NAME, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 2000,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Forja',
        notificationBody: 'Registrando tu recorrido',
        notificationColor: '#FF6B2C',
      },
    });
    return 'STARTED';
  } catch {
    // Expo Go y dispositivos sin servicios de ubicación caen acá: la distancia queda manual.
    return 'UNAVAILABLE';
  }
}

/**
 * Lectura directa en primer plano mientras la pantalla de cardio está abierta: evita el retardo
 * de JobScheduler que algunos fabricantes (como Samsung One UI) aplican a tareas de fondo.
 */
export async function watchForegroundGps(onFix: (fix: GpsFix) => void): Promise<() => void> {
  try {
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000,
        distanceInterval: 0,
      },
      (location) => {
        const fix = toGpsFix(location);
        recordGpsSignal([fix]);
        onFix(fix);
      },
    );
    return () => {
      subscription.remove();
    };
  } catch {
    return () => undefined;
  }
}

export async function stopGpsTracking(): Promise<void> {
  resetGpsSignal();
  try {
    if (await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(GPS_TASK_NAME);
    }
  } catch {
    // Nada que detener si el servicio nunca arrancó.
  }
}

export async function isGpsTrackingActive(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(GPS_TASK_NAME);
  } catch {
    return false;
  }
}

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { applyGpsFixesToActiveSession } from './activity.local';

export const GPS_TASK_NAME = 'forja-cardio-gps';

type LocationTaskBody = { locations: Location.LocationObject[] };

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
    await applyGpsFixesToActiveSession(
      data.locations.map((location) => ({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracyMeters: location.coords.accuracy,
        timestampMs: location.timestamp,
      })),
    );
  });
}

export type GpsStartResult = 'STARTED' | 'PERMISSION_DENIED' | 'UNAVAILABLE';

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
      distanceInterval: 5,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'Forja',
        notificationBody: 'Registrando tu recorrido',
        notificationColor: '#10B981',
      },
    });
    return 'STARTED';
  } catch {
    // Expo Go y dispositivos sin servicios de ubicación caen acá: la distancia queda manual.
    return 'UNAVAILABLE';
  }
}

export async function stopGpsTracking(): Promise<void> {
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

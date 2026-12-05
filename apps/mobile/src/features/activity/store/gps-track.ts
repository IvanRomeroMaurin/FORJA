import type { CardioDiscipline } from '@forja/domain';

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  timestampMs: number;
}

/** `last` es el último punto aceptado: la distancia se mide contra él, no contra el último recibido. */
export interface GpsTrackState {
  distanceMeters: number;
  last: GpsFix | null;
}

export const EMPTY_GPS_TRACK: GpsTrackState = { distanceMeters: 0, last: null };

/** Peor precisión horizontal que aceptamos; en ciudad >25 m suele ser rebote entre edificios. */
export const MAX_ACCEPTED_ACCURACY_METERS = 25;

/** Mínimo desplazamiento para ignorar jitter parado sin comerse giros en esquinas. */
const MIN_NOISE_FLOOR_METERS = 2;
const MAX_NOISE_FLOOR_METERS = 5;

/**
 * Velocidad máxima creíble por disciplina (m/s). Un salto mayor es un error de GPS
 * (típico al recuperar señal) y sumarlo inflaría la distancia en cientos de metros.
 */
export const MAX_PLAUSIBLE_SPEED_MS: Record<CardioDiscipline, number> = {
  CAMINATA: 4,
  TROTE: 9,
  SPRINT: 14,
  CICLISMO: 22,
  NATACION: 3,
};

const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(a: GpsFix, b: GpsFix): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface ApplyFixResult {
  state: GpsTrackState;
  accepted: boolean;
}

/**
 * Incorpora un punto al recorrido. Los puntos imprecisos se descartan; el primer punto aceptado
 * solo fija el ancla. Un movimiento menor al error del propio GPS se ignora sin mover el ancla,
 * así el jitter parado no suma metros pero un avance real lento sí termina contando.
 */
export function applyGpsFix(
  state: GpsTrackState,
  fix: GpsFix,
  discipline: CardioDiscipline,
): ApplyFixResult {
  if (fix.accuracyMeters !== null && fix.accuracyMeters > MAX_ACCEPTED_ACCURACY_METERS) {
    return { state, accepted: false };
  }
  if (state.last === null) {
    return { state: { distanceMeters: state.distanceMeters, last: fix }, accepted: true };
  }

  const elapsedSeconds = (fix.timestampMs - state.last.timestampMs) / 1000;
  if (elapsedSeconds <= 0) {
    return { state, accepted: false };
  }

  const stepMeters = haversineMeters(state.last, fix);
  // Tope en 5 m para no descartar puntos justo al doblar en una esquina con precisión urbana (15-25 m).
  const noiseFloor = Math.min(
    MAX_NOISE_FLOOR_METERS,
    Math.max(MIN_NOISE_FLOOR_METERS, (fix.accuracyMeters ?? 0) * 0.25),
  );
  if (stepMeters < noiseFloor) {
    return { state, accepted: false };
  }
  if (stepMeters / elapsedSeconds > MAX_PLAUSIBLE_SPEED_MS[discipline]) {
    return { state, accepted: false };
  }

  return {
    state: { distanceMeters: state.distanceMeters + stepMeters, last: fix },
    accepted: true,
  };
}

/** Tras una pausa se vuelve a anclar: lo que te movés pausado no es parte del recorrido. */
export function resetGpsAnchor(state: GpsTrackState): GpsTrackState {
  return { distanceMeters: state.distanceMeters, last: null };
}

/** Sin un punto reciente mostramos "sin señal" en vez de dejar creer que está midiendo. */
export function isGpsSignalFresh(
  lastTimestampMs: number | null,
  nowMs: number,
  maxAgeMs = 20_000,
): boolean {
  return lastTimestampMs !== null && nowMs - lastTimestampMs <= maxAgeMs;
}

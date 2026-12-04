import type { CardioIntervalKind } from '@forja/domain';

/**
 * Cronómetro de cardio basado en timestamps: `baseSeconds` acumula lo corrido hasta la última pausa
 * y `resumedAt` marca cuándo arrancó el tramo actual (null = en pausa). Nunca se cuenta con
 * `setInterval`, así el tiempo es exacto tras minimizar o recuperar la app.
 */
export interface CardioClock {
  baseSeconds: number;
  resumedAt: string | null;
}

export function startClock(nowMs: number): CardioClock {
  return { baseSeconds: 0, resumedAt: new Date(nowMs).toISOString() };
}

export function isClockRunning(clock: CardioClock): boolean {
  return clock.resumedAt !== null;
}

export function clockElapsedSeconds(clock: CardioClock, nowMs: number): number {
  if (clock.resumedAt === null) {
    return clock.baseSeconds;
  }
  const running = Math.max(0, Math.floor((nowMs - new Date(clock.resumedAt).getTime()) / 1000));
  return clock.baseSeconds + running;
}

export function pauseClock(clock: CardioClock, nowMs: number): CardioClock {
  if (clock.resumedAt === null) {
    return clock;
  }
  return { baseSeconds: clockElapsedSeconds(clock, nowMs), resumedAt: null };
}

export function resumeClock(clock: CardioClock, nowMs: number): CardioClock {
  if (clock.resumedAt !== null) {
    return clock;
  }
  return { baseSeconds: clock.baseSeconds, resumedAt: new Date(nowMs).toISOString() };
}

/** Bloque de intervalo todavía abierto: se mide con el reloj de la sesión, así la pausa no lo infla. */
export interface OpenInterval {
  kind: CardioIntervalKind;
  startSeconds: number;
}

export interface ClosedInterval {
  kind: CardioIntervalKind;
  durationSeconds: number;
  distanceMeters: number | null;
}

export function closeInterval(
  open: OpenInterval | null,
  elapsedSeconds: number,
  effortMeters: number | null,
): ClosedInterval | null {
  if (!open) {
    return null;
  }
  const durationSeconds = elapsedSeconds - open.startSeconds;
  if (durationSeconds < 1) {
    return null;
  }
  return {
    kind: open.kind,
    durationSeconds,
    distanceMeters: open.kind === 'EFFORT' ? effortMeters : null,
  };
}

/** Alterna esfuerzo/pausa: el primer toque abre un esfuerzo. */
export function nextIntervalKind(current: CardioIntervalKind | null): CardioIntervalKind {
  return current === 'EFFORT' ? 'REST' : 'EFFORT';
}

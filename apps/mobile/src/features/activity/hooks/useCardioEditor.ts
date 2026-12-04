import { useCallback, useState } from 'react';
import { ACTIVITY_LIMITS, type CardioDiscipline } from '@forja/domain';
import { parseDecimalInput } from '../../../shared/lib/format';
import type { LocalCardioSessionRecord } from '../data/activity.types';
import { type DistanceUnit, distanceFromDisplay, distanceToDisplay } from './activity-format';

export interface CardioEditorValues {
  discipline: CardioDiscipline;
  date: string;
  time: string;
  minutes: string;
  seconds: string;
  distance: string;
  rpe: number | null;
  notes: string;
}

export interface CardioEditorResult {
  discipline: CardioDiscipline;
  startedAt: string;
  durationSeconds: number;
  distanceKm: number | null;
  rpe: number | null;
  notes: string | null;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function initialEditorValues(
  session: LocalCardioSessionRecord | null,
  unit: DistanceUnit,
): CardioEditorValues {
  const startedAt = session ? new Date(session.startedAt) : new Date();
  const distance = distanceToDisplay(session?.distanceKm ?? null, unit);
  const duration = session?.durationSeconds ?? 0;
  return {
    discipline: session?.discipline ?? 'TROTE',
    date: `${startedAt.getFullYear()}-${pad(startedAt.getMonth() + 1)}-${pad(startedAt.getDate())}`,
    time: `${pad(startedAt.getHours())}:${pad(startedAt.getMinutes())}`,
    minutes: session ? String(Math.floor(duration / 60)) : '',
    seconds: session ? String(duration % 60) : '',
    distance: distance === null ? '' : String(distance),
    rpe: session?.rpe ?? null,
    notes: session?.notes ?? '',
  };
}

/** Valida los campos del formulario y los traduce a los tipos del dominio (distancia siempre en km). */
export function validateEditorValues(
  values: CardioEditorValues,
  unit: DistanceUnit,
  now: Date = new Date(),
): { result: CardioEditorResult } | { error: string } {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(values.date.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(values.time.trim());
  if (!dateMatch || !timeMatch) {
    return { error: 'Revisá la fecha (AAAA-MM-DD) y la hora (HH:MM).' };
  }
  const [, y, m, d] = dateMatch.map(Number);
  const hours = Number(timeMatch[1]);
  const minutesOfDay = Number(timeMatch[2]);
  const startedAt = new Date(y!, m! - 1, d!, hours, minutesOfDay, 0, 0);
  if (
    Number.isNaN(startedAt.getTime()) ||
    startedAt.getMonth() !== m! - 1 ||
    startedAt.getDate() !== d! ||
    hours > 23 ||
    minutesOfDay > 59
  ) {
    return { error: 'La fecha u hora no existe.' };
  }
  if (startedAt.getTime() > now.getTime() + 60_000) {
    return { error: 'La sesión no puede empezar en el futuro.' };
  }

  const minutes = values.minutes.trim() === '' ? 0 : Number(values.minutes);
  const seconds = values.seconds.trim() === '' ? 0 : Number(values.seconds);
  if (!Number.isInteger(minutes) || !Number.isInteger(seconds) || minutes < 0 || seconds < 0) {
    return { error: 'La duración debe ser en minutos y segundos enteros.' };
  }
  const durationSeconds = minutes * 60 + seconds;
  if (durationSeconds < 1 || durationSeconds > ACTIVITY_LIMITS.maxDurationSeconds) {
    return { error: 'La duración debe estar entre 1 segundo y 24 horas.' };
  }

  const distanceInput = parseDecimalInput(values.distance);
  if (values.distance.trim() !== '' && (distanceInput === null || distanceInput < 0)) {
    return { error: 'La distancia debe ser un número positivo.' };
  }
  const distanceKm = distanceInput === null ? null : distanceFromDisplay(distanceInput, unit);
  if (distanceKm !== null && distanceKm > ACTIVITY_LIMITS.maxDistanceKm) {
    return { error: `La distancia máxima es ${ACTIVITY_LIMITS.maxDistanceKm} km.` };
  }

  return {
    result: {
      discipline: values.discipline,
      startedAt: startedAt.toISOString(),
      durationSeconds,
      distanceKm,
      rpe: values.rpe,
      notes: values.notes.trim() === '' ? null : values.notes.trim(),
    },
  };
}

export function useCardioEditorState(initial: CardioEditorValues) {
  const [values, setValues] = useState<CardioEditorValues>(initial);
  const [error, setError] = useState<string | null>(null);

  const setField = useCallback(
    <K extends keyof CardioEditorValues>(key: K, value: CardioEditorValues[K]) => {
      setValues((current) => ({ ...current, [key]: value }));
      setError(null);
    },
    [],
  );

  return { values, error, setValues, setError, setField };
}

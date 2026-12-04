import type { CardioDiscipline } from '../enums/training.enums';
import { type PrCandidateSet, isEligibleForPersonalRecord } from './personal-records';
import { estimateOneRepMax } from './strength';

/**
 * Todas las fechas son claves `YYYY-MM-DD` del día calendario LOCAL del usuario, calculadas por quien
 * llama (el teléfono). Acá se opera solo sobre el texto con aritmética UTC, así el resultado no
 * depende de la zona horaria de la máquina que ejecuta la función.
 */
const MS_PER_DAY = 86_400_000;

function toUtcMs(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00.000Z`);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  return new Date(toUtcMs(dateKey) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Semana de lunes a domingo (convención local de Argentina). */
export function startOfWeekDateKey(dateKey: string): string {
  const dayOfWeek = new Date(toUtcMs(dateKey)).getUTCDay(); // 0 = domingo
  const offsetFromMonday = (dayOfWeek + 6) % 7;
  return addDaysToDateKey(dateKey, -offsetFromMonday);
}

// ---------------------------------------------------------------------------
// Racha de días activos
// ---------------------------------------------------------------------------

export interface ActiveDaysInput {
  workoutDates: readonly string[];
  cardioDates: readonly string[];
  stepLogs: readonly { date: string; steps: number }[];
  dailyStepGoal: number;
}

/** Día activo = al menos un entrenamiento (gym o cardio) o meta diaria de pasos cumplida. */
export function resolveActiveDays(input: ActiveDaysInput): Set<string> {
  const active = new Set<string>([...input.workoutDates, ...input.cardioDates]);
  for (const log of input.stepLogs) {
    if (input.dailyStepGoal > 0 && log.steps >= input.dailyStepGoal) {
      active.add(log.date);
    }
  }
  return active;
}

export interface StreakResult {
  current: number;
  longest: number;
  activeToday: boolean;
}

/**
 * La racha vigente cuenta días consecutivos hacia atrás. Si hoy todavía no es activo, no se
 * rompe: se cuenta desde ayer, porque el día aún no terminó y el usuario puede entrenar.
 */
export function calculateStreak(activeDays: ReadonlySet<string>, todayKey: string): StreakResult {
  const activeToday = activeDays.has(todayKey);
  let cursor = activeToday ? todayKey : addDaysToDateKey(todayKey, -1);
  let current = 0;
  while (activeDays.has(cursor)) {
    current += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  let longest = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of [...activeDays].sort()) {
    run = previous !== null && addDaysToDateKey(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return { current, longest, activeToday };
}

// ---------------------------------------------------------------------------
// Resumen semanal y series
// ---------------------------------------------------------------------------

export interface WorkoutDaySummaryInput {
  dateKey: string;
  durationMinutes: number;
  volumeKg: number;
}

export interface CardioDaySummaryInput {
  dateKey: string;
  discipline: CardioDiscipline;
  durationSeconds: number;
  distanceKm: number | null;
}

export interface WeekSummary {
  weekStart: string;
  workoutSessions: number;
  workoutMinutes: number;
  volumeKg: number;
  cardioSessions: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  steps: number;
  activeDays: number;
}

function inWeek(dateKey: string, weekStart: string): boolean {
  return dateKey >= weekStart && dateKey <= addDaysToDateKey(weekStart, 6);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function summarizeWeek(
  weekStart: string,
  data: {
    workouts: readonly WorkoutDaySummaryInput[];
    cardio: readonly CardioDaySummaryInput[];
    stepLogs: readonly { date: string; steps: number }[];
    activeDays: ReadonlySet<string>;
  },
): WeekSummary {
  const workouts = data.workouts.filter((w) => inWeek(w.dateKey, weekStart));
  const cardio = data.cardio.filter((c) => inWeek(c.dateKey, weekStart));
  const steps = data.stepLogs.filter((s) => inWeek(s.date, weekStart));
  let activeDays = 0;
  for (let i = 0; i < 7; i += 1) {
    if (data.activeDays.has(addDaysToDateKey(weekStart, i))) {
      activeDays += 1;
    }
  }

  return {
    weekStart,
    workoutSessions: workouts.length,
    workoutMinutes: workouts.reduce((sum, w) => sum + w.durationMinutes, 0),
    volumeKg: round2(workouts.reduce((sum, w) => sum + w.volumeKg, 0)),
    cardioSessions: cardio.length,
    cardioMinutes: Math.round(cardio.reduce((sum, c) => sum + c.durationSeconds, 0) / 60),
    cardioDistanceKm: round2(cardio.reduce((sum, c) => sum + (c.distanceKm ?? 0), 0)),
    steps: steps.reduce((sum, s) => sum + s.steps, 0),
    activeDays,
  };
}

export interface WeeklyVolumePoint {
  weekStart: string;
  volumeKg: number;
  sessions: number;
}

/** Volumen efectivo por semana, de la más vieja a la actual, incluyendo semanas en cero. */
export function buildWeeklyVolumeSeries(
  workouts: readonly WorkoutDaySummaryInput[],
  currentWeekStart: string,
  weeks: number,
): WeeklyVolumePoint[] {
  const series: WeeklyVolumePoint[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const weekStart = addDaysToDateKey(currentWeekStart, -7 * i);
    const inside = workouts.filter((w) => inWeek(w.dateKey, weekStart));
    series.push({
      weekStart,
      volumeKg: round2(inside.reduce((sum, w) => sum + w.volumeKg, 0)),
      sessions: inside.length,
    });
  }
  return series;
}

export interface CardioDisciplineTotals {
  discipline: CardioDiscipline;
  sessions: number;
  durationSeconds: number;
  distanceKm: number;
}

export function totalCardioByDiscipline(
  cardio: readonly CardioDaySummaryInput[],
): CardioDisciplineTotals[] {
  const totals = new Map<CardioDiscipline, CardioDisciplineTotals>();
  for (const session of cardio) {
    const entry = totals.get(session.discipline) ?? {
      discipline: session.discipline,
      sessions: 0,
      durationSeconds: 0,
      distanceKm: 0,
    };
    entry.sessions += 1;
    entry.durationSeconds += session.durationSeconds;
    entry.distanceKm = round2(entry.distanceKm + (session.distanceKm ?? 0));
    totals.set(session.discipline, entry);
  }
  return [...totals.values()].sort((a, b) => b.durationSeconds - a.durationSeconds);
}

// ---------------------------------------------------------------------------
// Evolución por ejercicio
// ---------------------------------------------------------------------------

export interface ExerciseSetHistoryInput extends PrCandidateSet {
  workoutSessionId: string;
  dateKey: string;
}

export interface ExerciseProgressPoint {
  workoutSessionId: string;
  dateKey: string;
  maxWeightKg: number;
  maxEstimated1Rm: number;
}

/**
 * Mejor peso y mejor 1RM estimado de cada sesión. Usa la misma elegibilidad que los PRs, así
 * CALENTAMIENTO y las series sin completar nunca aparecen en la evolución.
 */
export function buildExerciseProgress(
  sets: readonly ExerciseSetHistoryInput[],
): ExerciseProgressPoint[] {
  const bySession = new Map<string, ExerciseProgressPoint>();
  for (const set of sets) {
    if (!isEligibleForPersonalRecord(set)) {
      continue;
    }
    const point = bySession.get(set.workoutSessionId) ?? {
      workoutSessionId: set.workoutSessionId,
      dateKey: set.dateKey,
      maxWeightKg: 0,
      maxEstimated1Rm: 0,
    };
    point.maxWeightKg = Math.max(point.maxWeightKg, set.weightKg);
    point.maxEstimated1Rm = Math.max(
      point.maxEstimated1Rm,
      estimateOneRepMax(set.weightKg, set.reps),
    );
    bySession.set(set.workoutSessionId, point);
  }
  return [...bySession.values()].sort(
    (a, b) =>
      a.dateKey.localeCompare(b.dateKey) || a.workoutSessionId.localeCompare(b.workoutSessionId),
  );
}

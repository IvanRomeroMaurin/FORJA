import type { CardioDiscipline } from '../enums/training.enums';
import { addDaysToDateKey } from './progress';

export interface ReportWorkoutItem {
  dateKey: string;
  durationMinutes: number;
  volumeKg: number;
  caloriesKcal: number;
}

export interface ReportCardioItem {
  dateKey: string;
  discipline: CardioDiscipline;
  durationSeconds: number;
  distanceKm: number | null;
  caloriesKcal: number;
}

export interface ReportStepLogItem {
  date: string;
  steps: number;
  distanceKm: number;
  caloriesKcal: number;
}

export interface PeriodDailyPoint {
  dateKey: string;
  basalCaloriesKcal: number;
  totalCaloriesKcal: number;
  totalExpenditureKcal: number;
  workoutCaloriesKcal: number;
  cardioCaloriesKcal: number;
  stepCaloriesKcal: number;
  workoutMinutes: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  volumeKg: number;
  steps: number;
  sessionsCount: number;
}

export interface PeriodReportSummary {
  fromKey: string;
  toKey: string;
  totalDays: number;
  elapsedDays: number;
  basalDailyKcal: number;
  totalBasalCaloriesKcal: number;
  totalCaloriesKcal: number;
  totalExpenditureKcal: number;
  avgDailyCaloriesKcal: number;
  avgDailyExpenditureKcal: number;
  workoutCaloriesKcal: number;
  cardioCaloriesKcal: number;
  stepCaloriesKcal: number;
  activeMinutes: number;
  workoutSessions: number;
  workoutMinutes: number;
  volumeKg: number;
  cardioSessions: number;
  cardioMinutes: number;
  cardioDistanceKm: number;
  steps: number;
  stepDistanceKm: number;
  activeDays: number;
  dailyPoints: PeriodDailyPoint[];
}

export interface MonthlyWeekBucket {
  label: string;
  fromKey: string;
  toKey: string;
  basalCaloriesKcal: number;
  totalCaloriesKcal: number;
  totalExpenditureKcal: number;
  activeMinutes: number;
  steps: number;
}

const MS_PER_DAY = 86_400_000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toUtcMs(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00.000Z`);
}

function formatUtcDateKey(year: number, monthIndex: number, day: number): string {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

/** Devuelve `YYYY-MM-01` del mes al que pertenece `dateKey`. */
export function startOfMonthDateKey(dateKey: string): string {
  return `${dateKey.slice(0, 7)}-01`;
}

/** Devuelve el último día calendario (`28`..`31`) del mes al que pertenece `dateKey`. */
export function endOfMonthDateKey(dateKey: string): string {
  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(5, 7)); // 1..12
  return formatUtcDateKey(year, month, 0);
}

/** Desplaza `deltaMonths` meses y devuelve el primer día (`YYYY-MM-01`) del mes destino. */
export function shiftMonthDateKey(dateKey: string, deltaMonths: number): string {
  const year = Number(dateKey.slice(0, 4));
  const monthIndex = Number(dateKey.slice(5, 7)) - 1;
  return formatUtcDateKey(year, monthIndex + deltaMonths, 1);
}

/**
 * Consolida un reporte de actividad (diario, semanal o mensual) combinando musculación,
 * cardio y pasos diarios sobre `[fromKey, toKey]` inclusive.
 */
export function summarizePeriodReport(
  fromKey: string,
  toKey: string,
  data: {
    workouts: readonly ReportWorkoutItem[];
    cardio: readonly ReportCardioItem[];
    stepLogs: readonly ReportStepLogItem[];
    activeDays?: ReadonlySet<string>;
    basalDailyKcal?: number | null;
  },
  referenceTodayKey?: string,
): PeriodReportSummary {
  const safeEnd = toKey < fromKey ? fromKey : toKey;
  const totalDays = Math.max(1, Math.round((toUtcMs(safeEnd) - toUtcMs(fromKey)) / MS_PER_DAY) + 1);
  const basalDailyKcal =
    data.basalDailyKcal !== undefined &&
    data.basalDailyKcal !== null &&
    Number.isFinite(data.basalDailyKcal)
      ? Math.max(0, Math.round(data.basalDailyKcal))
      : 0;

  const byDate = new Map<string, PeriodDailyPoint>();
  for (let i = 0; i < totalDays; i += 1) {
    const dateKey = addDaysToDateKey(fromKey, i);
    byDate.set(dateKey, {
      dateKey,
      basalCaloriesKcal: 0,
      totalCaloriesKcal: 0,
      totalExpenditureKcal: 0,
      workoutCaloriesKcal: 0,
      cardioCaloriesKcal: 0,
      stepCaloriesKcal: 0,
      workoutMinutes: 0,
      cardioMinutes: 0,
      cardioDistanceKm: 0,
      volumeKg: 0,
      steps: 0,
      sessionsCount: 0,
    });
  }

  let workoutSessions = 0;
  let workoutMinutes = 0;
  let volumeKg = 0;
  let workoutCaloriesKcal = 0;

  for (const w of data.workouts) {
    const bucket = byDate.get(w.dateKey);
    if (!bucket) continue;
    workoutSessions += 1;
    workoutMinutes += w.durationMinutes;
    volumeKg += w.volumeKg;
    workoutCaloriesKcal += w.caloriesKcal;
    bucket.workoutMinutes += w.durationMinutes;
    bucket.volumeKg = round2(bucket.volumeKg + w.volumeKg);
    bucket.workoutCaloriesKcal += w.caloriesKcal;
    bucket.sessionsCount += 1;
  }

  let cardioSessions = 0;
  let cardioSeconds = 0;
  let cardioDistanceKm = 0;
  let cardioCaloriesKcal = 0;
  const cardioSecondsByDate = new Map<string, number>();

  for (const c of data.cardio) {
    const bucket = byDate.get(c.dateKey);
    if (!bucket) continue;
    cardioSessions += 1;
    cardioSeconds += c.durationSeconds;
    cardioDistanceKm += c.distanceKm ?? 0;
    cardioCaloriesKcal += c.caloriesKcal;
    cardioSecondsByDate.set(
      c.dateKey,
      (cardioSecondsByDate.get(c.dateKey) ?? 0) + c.durationSeconds,
    );
    bucket.cardioDistanceKm = round2(bucket.cardioDistanceKm + (c.distanceKm ?? 0));
    bucket.cardioCaloriesKcal += c.caloriesKcal;
    bucket.sessionsCount += 1;
  }

  let steps = 0;
  let stepDistanceKm = 0;
  let stepCaloriesKcal = 0;

  for (const s of data.stepLogs) {
    const bucket = byDate.get(s.date);
    if (!bucket) continue;
    steps += s.steps;
    stepDistanceKm += s.distanceKm;
    stepCaloriesKcal += s.caloriesKcal;
    bucket.steps += s.steps;
    bucket.stepCaloriesKcal += s.caloriesKcal;
  }

  const dailyPoints: PeriodDailyPoint[] = [];
  let activeDays = 0;
  let totalBasalCaloriesKcal = 0;

  for (const bucket of byDate.values()) {
    const isFuture = referenceTodayKey !== undefined && bucket.dateKey > referenceTodayKey;
    bucket.basalCaloriesKcal = isFuture ? 0 : basalDailyKcal;
    bucket.cardioMinutes = Math.round((cardioSecondsByDate.get(bucket.dateKey) ?? 0) / 60);
    bucket.totalCaloriesKcal =
      bucket.workoutCaloriesKcal + bucket.cardioCaloriesKcal + bucket.stepCaloriesKcal;
    bucket.totalExpenditureKcal = bucket.basalCaloriesKcal + bucket.totalCaloriesKcal;
    totalBasalCaloriesKcal += bucket.basalCaloriesKcal;
    dailyPoints.push(bucket);

    const isActive = data.activeDays
      ? data.activeDays.has(bucket.dateKey)
      : bucket.sessionsCount > 0 || bucket.steps > 0;
    if (isActive) {
      activeDays += 1;
    }
  }

  const totalCaloriesKcal = workoutCaloriesKcal + cardioCaloriesKcal + stepCaloriesKcal;
  const totalExpenditureKcal = totalBasalCaloriesKcal + totalCaloriesKcal;
  const cardioMinutes = Math.round(cardioSeconds / 60);

  let elapsedDays = totalDays;
  if (referenceTodayKey && referenceTodayKey >= fromKey && referenceTodayKey <= safeEnd) {
    elapsedDays = Math.max(
      1,
      Math.round((toUtcMs(referenceTodayKey) - toUtcMs(fromKey)) / MS_PER_DAY) + 1,
    );
  }

  return {
    fromKey,
    toKey: safeEnd,
    totalDays,
    elapsedDays,
    basalDailyKcal,
    totalBasalCaloriesKcal,
    totalCaloriesKcal,
    totalExpenditureKcal,
    avgDailyCaloriesKcal: Math.round(totalCaloriesKcal / elapsedDays),
    avgDailyExpenditureKcal: Math.round(totalExpenditureKcal / elapsedDays),
    workoutCaloriesKcal,
    cardioCaloriesKcal,
    stepCaloriesKcal,
    activeMinutes: workoutMinutes + cardioMinutes,
    workoutSessions,
    workoutMinutes,
    volumeKg: round2(volumeKg),
    cardioSessions,
    cardioMinutes,
    cardioDistanceKm: round2(cardioDistanceKm),
    steps,
    stepDistanceKm: round2(stepDistanceKm),
    activeDays,
    dailyPoints,
  };
}

/** Agrupa los puntos diarios de un mes en bloques de 7 días para graficar barras legibles. */
export function groupDailyPointsByWeek(
  dailyPoints: readonly PeriodDailyPoint[],
): MonthlyWeekBucket[] {
  const buckets: MonthlyWeekBucket[] = [];
  for (let start = 0; start < dailyPoints.length; start += 7) {
    const slice = dailyPoints.slice(start, start + 7);
    if (slice.length === 0) continue;
    buckets.push({
      label: `S${buckets.length + 1}`,
      fromKey: slice[0]!.dateKey,
      toKey: slice[slice.length - 1]!.dateKey,
      basalCaloriesKcal: slice.reduce((sum, d) => sum + d.basalCaloriesKcal, 0),
      totalCaloriesKcal: slice.reduce((sum, d) => sum + d.totalCaloriesKcal, 0),
      totalExpenditureKcal: slice.reduce((sum, d) => sum + d.totalExpenditureKcal, 0),
      activeMinutes: slice.reduce((sum, d) => sum + d.workoutMinutes + d.cardioMinutes, 0),
      steps: slice.reduce((sum, d) => sum + d.steps, 0),
    });
  }
  return buckets;
}

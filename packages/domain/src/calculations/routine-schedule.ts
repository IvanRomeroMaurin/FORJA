import type { RoutineWeekday } from '../contracts/routines.schema';

export type NextRoutineDayReason = 'SCHEDULED_TODAY' | 'NEXT_IN_ROTATION' | 'FIRST_DAY';

export interface SchedulableRoutineDay {
  id: string;
  orderIndex: number;
  scheduledWeekday: number | null;
}

export interface CompletedRoutineWorkoutRef {
  routineId: string | null;
  routineDayId: string | null;
  finishedAt: string | null;
}

export interface NextRoutineDayResolution<TDay extends SchedulableRoutineDay> {
  day: TDay;
  reason: NextRoutineDayReason;
  completedToday: boolean;
}

/** Convierte una fecha a día de la semana ISO-8601 (1 = Lunes … 7 = Domingo) en hora local. */
export function getIsoWeekday(date: Date): RoutineWeekday {
  const jsDay = date.getDay();
  return (jsDay === 0 ? 7 : jsDay) as RoutineWeekday;
}

function isSameLocalCalendarDay(isoTimestamp: string, reference: Date): boolean {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth() &&
    parsed.getDate() === reference.getDate()
  );
}

/**
 * Resuelve qué día de la rutina activa conviene entrenar hoy combinando dos estrategias:
 * 1. Si hay un día asignado al día de la semana actual (`scheduledWeekday`) aún sin completar hoy,
 *    lo sugiere como `SCHEDULED_TODAY`.
 * 2. En caso contrario, rota secuencialmente al día siguiente del último entrenamiento completado
 *    de esa rutina (`NEXT_IN_ROTATION`), o al primer día si todavía no hay historial (`FIRST_DAY`).
 */
export function resolveNextRoutineDay<TDay extends SchedulableRoutineDay>(
  days: readonly TDay[],
  recentWorkouts: readonly CompletedRoutineWorkoutRef[],
  routineId: string,
  now: Date = new Date(),
): NextRoutineDayResolution<TDay> | null {
  if (days.length === 0) {
    return null;
  }

  const orderedDays = [...days].sort((a, b) => a.orderIndex - b.orderIndex);
  const routineWorkouts = recentWorkouts
    .filter(
      (workout): workout is CompletedRoutineWorkoutRef & { finishedAt: string } =>
        workout.routineId === routineId && workout.finishedAt !== null,
    )
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));

  const completedTodayDayIds = new Set<string>();
  let completedToday = false;
  for (const workout of routineWorkouts) {
    if (isSameLocalCalendarDay(workout.finishedAt, now)) {
      completedToday = true;
      if (workout.routineDayId) {
        completedTodayDayIds.add(workout.routineDayId);
      }
    }
  }

  const todayWeekday = getIsoWeekday(now);
  const scheduledToday = orderedDays.find(
    (day) => day.scheduledWeekday === todayWeekday && !completedTodayDayIds.has(day.id),
  );
  if (scheduledToday) {
    return {
      day: scheduledToday,
      reason: 'SCHEDULED_TODAY',
      completedToday,
    };
  }

  for (const workout of routineWorkouts) {
    if (!workout.routineDayId) {
      continue;
    }
    const lastIndex = orderedDays.findIndex((day) => day.id === workout.routineDayId);
    if (lastIndex >= 0) {
      const nextDay = orderedDays[(lastIndex + 1) % orderedDays.length]!;
      return {
        day: nextDay,
        reason: 'NEXT_IN_ROTATION',
        completedToday,
      };
    }
  }

  return {
    day: orderedDays[0]!,
    reason: 'FIRST_DAY',
    completedToday,
  };
}

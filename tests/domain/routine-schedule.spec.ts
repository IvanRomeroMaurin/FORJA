import { describe, expect, it } from 'vitest';
import { getIsoWeekday, resolveNextRoutineDay } from '@forja/domain';

describe('routine-schedule', () => {
  const routineId = 'routine-1';
  const days = [
    { id: 'd1', orderIndex: 0, scheduledWeekday: null as number | null },
    { id: 'd2', orderIndex: 1, scheduledWeekday: null as number | null },
    { id: 'd3', orderIndex: 2, scheduledWeekday: null as number | null },
  ];

  it('converts JS Date days to ISO-8601 weekdays (1=Mon .. 7=Sun)', () => {
    expect(getIsoWeekday(new Date(2026, 11, 7, 10, 0))).toBe(1); // Lunes 7 dic 2026
    expect(getIsoWeekday(new Date(2026, 11, 12, 10, 0))).toBe(6); // Sábado 12 dic 2026
    expect(getIsoWeekday(new Date(2026, 11, 13, 10, 0))).toBe(7); // Domingo 13 dic 2026
  });

  it('returns FIRST_DAY when there is no history and no scheduled weekday for today', () => {
    const res = resolveNextRoutineDay(days, [], routineId, new Date(2026, 11, 7, 10, 0));
    expect(res).toEqual({ day: days[0], reason: 'FIRST_DAY', completedToday: false });
  });

  it('rotates sequentially based on the latest completed workout of that routine', () => {
    const res1 = resolveNextRoutineDay(
      days,
      [
        { routineId: 'other', routineDayId: 'x', finishedAt: '2026-12-06T20:00:00.000Z' },
        { routineId, routineDayId: 'd1', finishedAt: '2026-12-05T18:00:00.000Z' },
      ],
      routineId,
      new Date(2026, 11, 7, 10, 0),
    );
    expect(res1).toEqual({ day: days[1], reason: 'NEXT_IN_ROTATION', completedToday: false });

    // Wrap-around desde el último día al primero
    const resWrap = resolveNextRoutineDay(
      days,
      [{ routineId, routineDayId: 'd3', finishedAt: '2026-12-06T18:00:00.000Z' }],
      routineId,
      new Date(2026, 11, 7, 10, 0),
    );
    expect(resWrap).toEqual({ day: days[0], reason: 'NEXT_IN_ROTATION', completedToday: false });
  });

  it('prioritizes scheduledWeekday matching today when not yet completed today', () => {
    const scheduledDays = [
      { id: 'd1', orderIndex: 0, scheduledWeekday: 1 }, // Lunes
      { id: 'd2', orderIndex: 1, scheduledWeekday: 3 }, // Miércoles
      { id: 'd3', orderIndex: 2, scheduledWeekday: 5 }, // Viernes
    ];
    const wednesday = new Date(2026, 11, 9, 10, 0); // Miércoles 9 dic 2026

    const res = resolveNextRoutineDay(
      scheduledDays,
      [{ routineId, routineDayId: 'd2', finishedAt: '2026-12-07T15:00:00.000Z' }],
      routineId,
      wednesday,
    );
    expect(res).toEqual({
      day: scheduledDays[1],
      reason: 'SCHEDULED_TODAY',
      completedToday: false,
    });
  });

  it('falls back to NEXT_IN_ROTATION with completedToday=true once today scheduled day is done', () => {
    const scheduledDays = [
      { id: 'd1', orderIndex: 0, scheduledWeekday: 1 },
      { id: 'd2', orderIndex: 1, scheduledWeekday: 3 },
      { id: 'd3', orderIndex: 2, scheduledWeekday: 5 },
    ];
    const monday = new Date(2026, 11, 7, 19, 0);

    const res = resolveNextRoutineDay(
      scheduledDays,
      [{ routineId, routineDayId: 'd1', finishedAt: new Date(2026, 11, 7, 10, 0).toISOString() }],
      routineId,
      monday,
    );
    expect(res).toEqual({
      day: scheduledDays[1],
      reason: 'NEXT_IN_ROTATION',
      completedToday: true,
    });
  });

  it('returns null for empty day lists', () => {
    expect(resolveNextRoutineDay([], [], routineId)).toBeNull();
  });
});

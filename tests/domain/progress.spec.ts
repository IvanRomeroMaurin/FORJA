import { describe, expect, it } from 'vitest';
import {
  addDaysToDateKey,
  buildExerciseProgress,
  buildWeeklyVolumeSeries,
  calculateStreak,
  resolveActiveDays,
  startOfWeekDateKey,
  summarizeWeek,
  totalCardioByDiscipline,
} from '@forja/domain';

describe('date keys', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDateKey('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('finds the Monday of the week, treating Sunday as the last day', () => {
    expect(startOfWeekDateKey('2026-12-04')).toBe('2026-11-30'); // viernes
    expect(startOfWeekDateKey('2026-11-30')).toBe('2026-11-30'); // lunes
    expect(startOfWeekDateKey('2026-12-06')).toBe('2026-11-30'); // domingo
  });
});

describe('active days and streak', () => {
  const days = (...keys: string[]) => new Set(keys);

  it('counts a day with a workout, cardio or the step goal reached', () => {
    const active = resolveActiveDays({
      workoutDates: ['2026-12-01'],
      cardioDates: ['2026-12-02'],
      stepLogs: [
        { date: '2026-12-03', steps: 8000 },
        { date: '2026-12-04', steps: 7999 },
      ],
      dailyStepGoal: 8000,
    });
    expect([...active].sort()).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });

  it('ignores steps when the goal is zero', () => {
    expect(
      resolveActiveDays({
        workoutDates: [],
        cardioDates: [],
        stepLogs: [{ date: '2026-12-03', steps: 5 }],
        dailyStepGoal: 0,
      }).size,
    ).toBe(0);
  });

  it('counts consecutive days ending today', () => {
    expect(calculateStreak(days('2026-12-02', '2026-12-03', '2026-12-04'), '2026-12-04')).toEqual({
      current: 3,
      longest: 3,
      activeToday: true,
    });
  });

  it('does not break the streak while today is still pending', () => {
    const result = calculateStreak(days('2026-12-02', '2026-12-03'), '2026-12-04');
    expect(result.current).toBe(2);
    expect(result.activeToday).toBe(false);
  });

  it('breaks the streak after a fully missed day', () => {
    const result = calculateStreak(days('2026-12-01', '2026-12-02'), '2026-12-04');
    expect(result.current).toBe(0);
    expect(result.longest).toBe(2);
  });

  it('reports the longest historical run separately from the current one', () => {
    const result = calculateStreak(
      days('2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-12-04'),
      '2026-12-04',
    );
    expect(result).toEqual({ current: 1, longest: 4, activeToday: true });
  });

  it('handles an empty history', () => {
    expect(calculateStreak(new Set(), '2026-12-04')).toEqual({
      current: 0,
      longest: 0,
      activeToday: false,
    });
  });

  it('keeps a streak across a month change', () => {
    expect(calculateStreak(days('2026-11-30', '2026-12-01'), '2026-12-01').current).toBe(2);
  });
});

describe('week summary and series', () => {
  const workouts = [
    { dateKey: '2026-11-30', durationMinutes: 60, volumeKg: 5000 },
    { dateKey: '2026-12-03', durationMinutes: 45, volumeKg: 3000.5 },
    { dateKey: '2026-11-29', durationMinutes: 50, volumeKg: 9999 }, // semana anterior
  ];
  const cardio = [
    { dateKey: '2026-12-01', discipline: 'TROTE' as const, durationSeconds: 1800, distanceKm: 5 },
    {
      dateKey: '2026-12-02',
      discipline: 'CICLISMO' as const,
      durationSeconds: 3600,
      distanceKm: null,
    },
    { dateKey: '2026-12-07', discipline: 'TROTE' as const, durationSeconds: 600, distanceKm: 1 }, // semana siguiente
  ];
  const stepLogs = [
    { date: '2026-12-01', steps: 9000 },
    { date: '2026-12-06', steps: 1000 },
    { date: '2026-12-07', steps: 5000 },
  ];

  it('aggregates only the days inside Monday to Sunday', () => {
    const summary = summarizeWeek('2026-11-30', {
      workouts,
      cardio,
      stepLogs,
      activeDays: new Set(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07']),
    });
    expect(summary).toEqual({
      weekStart: '2026-11-30',
      workoutSessions: 2,
      workoutMinutes: 105,
      volumeKg: 8000.5,
      cardioSessions: 2,
      cardioMinutes: 90,
      cardioDistanceKm: 5,
      steps: 10000,
      activeDays: 4,
    });
  });

  it('builds a weekly volume series with empty weeks as zero, oldest first', () => {
    const series = buildWeeklyVolumeSeries(workouts, '2026-11-30', 3);
    expect(series.map((p) => [p.weekStart, p.volumeKg, p.sessions])).toEqual([
      ['2026-11-16', 0, 0],
      ['2026-11-23', 9999, 1],
      ['2026-11-30', 8000.5, 2],
    ]);
  });

  it('totals cardio by discipline ordered by time spent', () => {
    const totals = totalCardioByDiscipline(cardio);
    expect(totals.map((t) => t.discipline)).toEqual(['CICLISMO', 'TROTE']);
    expect(totals[1]).toMatchObject({ sessions: 2, durationSeconds: 2400, distanceKm: 6 });
  });
});

describe('exercise progress', () => {
  const set = (
    sessionId: string,
    dateKey: string,
    weightKg: number,
    reps: number,
    overrides: Record<string, unknown> = {},
  ) => ({
    id: `${sessionId}-${weightKg}-${reps}`,
    workoutSessionId: sessionId,
    dateKey,
    weightKg,
    reps,
    setType: 'EFECTIVA' as const,
    completed: true,
    ...overrides,
  });

  it('takes the best weight and best estimated 1RM per session, ordered by date', () => {
    const points = buildExerciseProgress([
      set('b', '2026-12-04', 100, 5),
      set('a', '2026-12-01', 80, 10),
      set('a', '2026-12-01', 90, 3),
    ]);
    expect(points).toEqual([
      { workoutSessionId: 'a', dateKey: '2026-12-01', maxWeightKg: 90, maxEstimated1Rm: 106.67 },
      { workoutSessionId: 'b', dateKey: '2026-12-04', maxWeightKg: 100, maxEstimated1Rm: 116.67 },
    ]);
  });

  it('never counts warm-up or incomplete sets', () => {
    const points = buildExerciseProgress([
      set('a', '2026-12-01', 200, 5, { setType: 'CALENTAMIENTO' }),
      set('a', '2026-12-01', 150, 5, { completed: false }),
      set('a', '2026-12-01', 60, 8),
    ]);
    expect(points).toHaveLength(1);
    expect(points[0]?.maxWeightKg).toBe(60);
  });

  it('omits sessions with no eligible set', () => {
    expect(
      buildExerciseProgress([set('a', '2026-12-01', 50, 5, { setType: 'CALENTAMIENTO' })]),
    ).toEqual([]);
  });
});

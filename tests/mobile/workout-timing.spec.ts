import { describe, expect, it } from 'vitest';
import {
  getQuickWorkoutDateOptions,
  resolveWorkoutTiming,
} from '../../apps/mobile/src/features/workouts/hooks/workout-timing';
import { toLocalDateKey } from '../../apps/mobile/src/shared/lib/format';

describe('workout timing (retroactive & edit)', () => {
  const fixedNow = new Date(2026, 11, 11, 20, 30, 0, 0); // 2026-12-11 20:30 local

  it('computes exact startedAt and finishedAt for a 60-minute session logged today', () => {
    const out = resolveWorkoutTiming({
      dateKey: '2026-12-11',
      durationMinutesText: '60',
      now: fixedNow,
    });

    expect('result' in out).toBe(true);
    if ('result' in out) {
      expect(out.result.durationMinutes).toBe(60);
      const diffMinutes =
        (new Date(out.result.finishedAt).getTime() - new Date(out.result.startedAt).getTime()) /
        60_000;
      expect(diffMinutes).toBe(60);
      expect(toLocalDateKey(new Date(out.result.finishedAt))).toBe('2026-12-11');
    }
  });

  it('places a past-date workout on the requested calendar day with exact duration', () => {
    const out = resolveWorkoutTiming({
      dateKey: '2026-12-09',
      durationMinutesText: '75',
      now: fixedNow,
    });

    expect('result' in out).toBe(true);
    if ('result' in out) {
      expect(out.result.durationMinutes).toBe(75);
      expect(toLocalDateKey(new Date(out.result.finishedAt))).toBe('2026-12-09');
      expect(toLocalDateKey(new Date(out.result.startedAt))).toBe('2026-12-09');
    }
  });

  it('preserves anchor finish timestamp when editing duration on the same date', () => {
    const anchor = new Date(2026, 11, 10, 14, 15, 0, 0).toISOString();
    const out = resolveWorkoutTiming({
      dateKey: '2026-12-10',
      durationMinutesText: '60',
      anchorFinishedAt: anchor,
      now: fixedNow,
    });

    expect('result' in out).toBe(true);
    if ('result' in out) {
      expect(out.result.finishedAt).toBe(anchor);
      const diffMinutes =
        (new Date(out.result.finishedAt).getTime() - new Date(out.result.startedAt).getTime()) /
        60_000;
      expect(diffMinutes).toBe(60);
    }
  });

  it('rejects future dates, invalid dates, and out-of-range durations', () => {
    expect(
      'error' in
        resolveWorkoutTiming({
          dateKey: '2026-12-12',
          durationMinutesText: '60',
          now: fixedNow,
        }),
    ).toBe(true);

    expect(
      'error' in
        resolveWorkoutTiming({
          dateKey: '2026-02-30',
          durationMinutesText: '60',
          now: fixedNow,
        }),
    ).toBe(true);

    expect(
      'error' in
        resolveWorkoutTiming({
          dateKey: '2026-12-11',
          durationMinutesText: '0',
          now: fixedNow,
        }),
    ).toBe(true);

    expect(
      'error' in
        resolveWorkoutTiming({
          dateKey: '2026-12-11',
          durationMinutesText: '601',
          now: fixedNow,
        }),
    ).toBe(true);
  });

  it('provides Hoy and Ayer quick date options', () => {
    const options = getQuickWorkoutDateOptions(fixedNow);
    expect(options).toEqual([
      { label: 'Hoy', dateKey: '2026-12-11' },
      { label: 'Ayer', dateKey: '2026-12-10' },
    ]);
  });
});

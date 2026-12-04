import { describe, expect, it } from 'vitest';
import {
  clockElapsedSeconds,
  closeInterval,
  isClockRunning,
  nextIntervalKind,
  pauseClock,
  resumeClock,
  startClock,
} from '@mobile/features/activity/store/cardio-clock';
import {
  formatClock,
  formatPace,
  parseDecimalInput,
  toLocalDateKey,
} from '@mobile/shared/lib/format';

const T0 = Date.parse('2026-12-04T10:00:00.000Z');

describe('cardio clock', () => {
  it('counts elapsed time from timestamps, not ticks', () => {
    const clock = startClock(T0);
    expect(clockElapsedSeconds(clock, T0 + 90_500)).toBe(90);
  });

  it('freezes while paused and resumes without counting the pause', () => {
    const running = startClock(T0);
    const paused = pauseClock(running, T0 + 60_000);
    expect(isClockRunning(paused)).toBe(false);
    expect(clockElapsedSeconds(paused, T0 + 600_000)).toBe(60);

    const resumed = resumeClock(paused, T0 + 600_000);
    expect(clockElapsedSeconds(resumed, T0 + 630_000)).toBe(90);
  });

  it('survives an app restart because the state is just two serializable fields', () => {
    const persisted = JSON.parse(JSON.stringify(startClock(T0)));
    expect(clockElapsedSeconds(persisted, T0 + 3_661_000)).toBe(3661);
  });

  it('pause and resume are idempotent', () => {
    const paused = pauseClock(startClock(T0), T0 + 10_000);
    expect(pauseClock(paused, T0 + 99_000)).toEqual(paused);
    const resumed = resumeClock(paused, T0 + 20_000);
    expect(resumeClock(resumed, T0 + 50_000)).toEqual(resumed);
  });

  it('never returns negative elapsed time if the device clock goes backwards', () => {
    expect(clockElapsedSeconds(startClock(T0), T0 - 5_000)).toBe(0);
  });
});

describe('intervals', () => {
  it('closes an effort with the configured meters and a rest without distance', () => {
    expect(closeInterval({ kind: 'EFFORT', startSeconds: 10 }, 30, 100)).toEqual({
      kind: 'EFFORT',
      durationSeconds: 20,
      distanceMeters: 100,
    });
    expect(closeInterval({ kind: 'REST', startSeconds: 30 }, 90, 100)).toEqual({
      kind: 'REST',
      durationSeconds: 60,
      distanceMeters: null,
    });
  });

  it('drops blocks shorter than one second and handles no open block', () => {
    expect(closeInterval({ kind: 'EFFORT', startSeconds: 10 }, 10, null)).toBeNull();
    expect(closeInterval(null, 10, null)).toBeNull();
  });

  it('alternates effort and rest starting with effort', () => {
    expect(nextIntervalKind(null)).toBe('EFFORT');
    expect(nextIntervalKind('EFFORT')).toBe('REST');
    expect(nextIntervalKind('REST')).toBe('EFFORT');
  });
});

describe('format helpers', () => {
  it('formats clocks', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(75)).toBe('01:15');
    expect(formatClock(3661)).toBe('1:01:01');
    expect(formatClock(-4)).toBe('00:00');
  });

  it('formats pace and carries rounded seconds', () => {
    expect(formatPace(5.5)).toBe('5:30');
    expect(formatPace(5.999)).toBe('6:00');
    expect(formatPace(null)).toBe('—');
    expect(formatPace(0)).toBe('—');
  });

  it('builds local date keys and parses decimals', () => {
    expect(toLocalDateKey(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(parseDecimalInput('5,25')).toBe(5.25);
    expect(parseDecimalInput(' 7.5 ')).toBe(7.5);
    expect(parseDecimalInput('')).toBeNull();
    expect(parseDecimalInput('abc')).toBeNull();
  });
});

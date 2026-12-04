import { describe, expect, it } from 'vitest';
import {
  distanceFromDisplay,
  distanceToDisplay,
  formatDistance,
  paceForUnit,
} from '@mobile/features/activity/hooks/activity-format';
import {
  type CardioEditorValues,
  initialEditorValues,
  validateEditorValues,
} from '@mobile/features/activity/hooks/useCardioEditor';
import { estimateStepMetrics } from '@mobile/features/activity/store/step-metrics';

const NOW = new Date(2026, 11, 4, 18, 0, 0);

function values(overrides: Partial<CardioEditorValues> = {}): CardioEditorValues {
  return {
    discipline: 'TROTE',
    date: '2026-12-04',
    time: '07:30',
    minutes: '30',
    seconds: '0',
    distance: '5',
    rpe: 7,
    notes: '',
    ...overrides,
  };
}

describe('cardio editor validation', () => {
  it('translates valid fields into domain values with distance in km', () => {
    const outcome = validateEditorValues(values({ distance: '3,1' }), 'mi', NOW);
    expect('result' in outcome).toBe(true);
    if ('result' in outcome) {
      expect(outcome.result.durationSeconds).toBe(1800);
      expect(outcome.result.distanceKm).toBeCloseTo(4.99, 1);
      expect(outcome.result.notes).toBeNull();
      expect(new Date(outcome.result.startedAt).getTime()).toBe(
        new Date(2026, 11, 4, 7, 30).getTime(),
      );
    }
  });

  it('treats empty distance as null', () => {
    const outcome = validateEditorValues(values({ distance: '' }), 'km', NOW);
    expect('result' in outcome && outcome.result.distanceKm).toBe(null);
  });

  it.each([
    ['bad date format', { date: '04/12/2026' }],
    ['impossible date', { date: '2026-02-31' }],
    ['hour out of range', { time: '25:00' }],
    ['future start', { date: '2026-12-05' }],
    ['zero duration', { minutes: '0', seconds: '0' }],
    ['more than 24 hours', { minutes: '1441' }],
    ['fractional minutes', { minutes: '3.5' }],
    ['negative distance', { distance: '-2' }],
    ['non numeric distance', { distance: 'abc' }],
    ['distance above limit', { distance: '501' }],
  ])('rejects %s', (_label, patch) => {
    expect('error' in validateEditorValues(values(patch), 'km', NOW)).toBe(true);
  });

  it('round-trips an existing session through the editor values', () => {
    const initial = initialEditorValues(
      {
        discipline: 'CICLISMO',
        startedAt: new Date(2026, 11, 3, 9, 5).toISOString(),
        durationSeconds: 3725,
        distanceKm: 20,
        rpe: 6,
        notes: 'lluvia',
      } as never,
      'km',
    );
    expect(initial).toMatchObject({
      discipline: 'CICLISMO',
      date: '2026-12-03',
      time: '09:05',
      minutes: '62',
      seconds: '5',
      distance: '20',
      rpe: 6,
      notes: 'lluvia',
    });
  });
});

describe('distance helpers', () => {
  it('converts between km and the display unit', () => {
    expect(distanceToDisplay(10, 'km')).toBe(10);
    expect(distanceToDisplay(10, 'mi')).toBeCloseTo(6.21, 2);
    expect(distanceFromDisplay(6.21, 'mi')).toBeCloseTo(9.99, 1);
    expect(distanceToDisplay(null, 'km')).toBeNull();
  });

  it('formats distance and converts pace per unit', () => {
    expect(formatDistance(null, 'km')).toBe('—');
    expect(formatDistance(5, 'km')).toContain('km');
    expect(paceForUnit(6, 'km')).toBe(6);
    expect(paceForUnit(6, 'mi')).toBeCloseTo(9.66, 2);
    expect(paceForUnit(null, 'mi')).toBeNull();
  });
});

describe('step metrics (offline estimate)', () => {
  const biometrics = { heightCm: 180, biologicalSex: 'MASCULINO' as const, weightKg: 70 };

  it('matches the server formula so synced numbers do not jump', () => {
    expect(estimateStepMetrics(10000, biometrics)).toEqual({
      distanceKm: 7.47,
      estimatedCaloriesKcal: 298,
    });
  });

  it('returns zeros without biometrics and zero calories without weight', () => {
    expect(estimateStepMetrics(5000, null)).toEqual({ distanceKm: 0, estimatedCaloriesKcal: 0 });
    const noWeight = estimateStepMetrics(5000, { ...biometrics, weightKg: null });
    expect(noWeight.distanceKm).toBeGreaterThan(0);
    expect(noWeight.estimatedCaloriesKcal).toBe(0);
  });
});

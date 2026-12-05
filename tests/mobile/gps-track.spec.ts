import { describe, expect, it } from 'vitest';
import {
  EMPTY_GPS_TRACK,
  type GpsFix,
  applyGpsFix,
  haversineMeters,
  isGpsSignalFresh,
  resetGpsAnchor,
} from '@mobile/features/activity/store/gps-track';
import {
  recentStepDates,
  shouldAdoptHealthSteps,
} from '@mobile/features/activity/store/health-steps-policy';

const T0 = 1_700_000_000_000;
// ~0.0009° de latitud ≈ 100 m
const fix = (latOffset: number, seconds: number, accuracy: number | null = 5): GpsFix => ({
  latitude: -34.6 + latOffset,
  longitude: -58.4,
  accuracyMeters: accuracy,
  timestampMs: T0 + seconds * 1000,
});

describe('haversineMeters', () => {
  it('measures roughly 111 km per degree of latitude', () => {
    expect(haversineMeters(fix(0, 0), fix(1, 0))).toBeGreaterThan(110_000);
    expect(haversineMeters(fix(0, 0), fix(1, 0))).toBeLessThan(112_000);
  });

  it('is zero for the same point', () => {
    expect(haversineMeters(fix(0, 0), fix(0, 5))).toBe(0);
  });
});

describe('applyGpsFix', () => {
  it('uses the first accepted fix only as the anchor', () => {
    const { state, accepted } = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'TROTE');
    expect(accepted).toBe(true);
    expect(state.distanceMeters).toBe(0);
    expect(state.last).not.toBeNull();
  });

  it('accumulates real movement', () => {
    let state = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'TROTE').state;
    state = applyGpsFix(state, fix(0.0009, 30), 'TROTE').state; // ~100 m en 30 s = 3.3 m/s
    state = applyGpsFix(state, fix(0.0018, 60), 'TROTE').state;
    expect(state.distanceMeters).toBeGreaterThan(195);
    expect(state.distanceMeters).toBeLessThan(205);
  });

  it('discards imprecise fixes without touching the anchor', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'TROTE').state;
    const result = applyGpsFix(start, fix(0.0009, 30, 80), 'TROTE');
    expect(result.accepted).toBe(false);
    expect(result.state).toBe(start);
  });

  it('ignores stationary jitter below the noise floor', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'TROTE').state;
    const result = applyGpsFix(start, fix(0.00001, 5), 'TROTE'); // ~1 m
    expect(result.accepted).toBe(false);
    expect(result.state.distanceMeters).toBe(0);
  });

  it('keeps the anchor so slow real progress eventually counts', () => {
    let state = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'CAMINATA').state;
    for (let i = 1; i <= 10; i += 1) {
      state = applyGpsFix(state, fix(0.00001 * i, i * 5), 'CAMINATA').state; // ~1 m cada 5 s
    }
    expect(state.distanceMeters).toBeGreaterThan(8);
  });

  it('rejects GPS jumps that are impossible for the discipline', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'CAMINATA').state;
    const jump = applyGpsFix(start, fix(0.009, 10), 'CAMINATA'); // 1 km en 10 s
    expect(jump.accepted).toBe(false);
    expect(jump.state.distanceMeters).toBe(0);
  });

  it('allows the same speed for cycling that would be a jump for walking', () => {
    const walkStart = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'CAMINATA').state;
    const bikeStart = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'CICLISMO').state;
    const next = fix(0.0027, 30); // ~300 m en 30 s = 10 m/s
    expect(applyGpsFix(walkStart, next, 'CAMINATA').accepted).toBe(false);
    expect(applyGpsFix(bikeStart, next, 'CICLISMO').accepted).toBe(true);
  });

  it('ignores out-of-order or repeated timestamps', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 10), 'TROTE').state;
    expect(applyGpsFix(start, fix(0.0009, 10), 'TROTE').accepted).toBe(false);
    expect(applyGpsFix(start, fix(0.0009, 5), 'TROTE').accepted).toBe(false);
  });

  it('accepts a 6 m corner turn even with 20 m urban accuracy so corners are not cut', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0, 20), 'CAMINATA').state;
    const cornerFix: GpsFix = {
      latitude: -34.6 + 0.000055, // ~6.1 m
      longitude: -58.4,
      accuracyMeters: 20,
      timestampMs: T0 + 5_000,
    };
    const res = applyGpsFix(start, cornerFix, 'CAMINATA');
    expect(res.accepted).toBe(true);
    expect(res.state.distanceMeters).toBeGreaterThan(5.5);
  });

  it('accepts fixes with unknown accuracy', () => {
    const start = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0, null), 'TROTE').state;
    expect(applyGpsFix(start, fix(0.0009, 30, null), 'TROTE').accepted).toBe(true);
  });
});

describe('pause handling and signal', () => {
  it('re-anchoring after a pause does not count the distance moved while paused', () => {
    let state = applyGpsFix(EMPTY_GPS_TRACK, fix(0, 0), 'TROTE').state;
    state = applyGpsFix(state, fix(0.0009, 30), 'TROTE').state;
    const before = state.distanceMeters;
    state = resetGpsAnchor(state);
    expect(state.last).toBeNull();
    state = applyGpsFix(state, fix(0.01, 600), 'TROTE').state; // se movió lejos pausado
    expect(state.distanceMeters).toBe(before);
  });

  it('reports signal freshness', () => {
    expect(isGpsSignalFresh(null, T0)).toBe(false);
    expect(isGpsSignalFresh(T0, T0 + 10_000)).toBe(true);
    expect(isGpsSignalFresh(T0, T0 + 30_000)).toBe(false);
  });
});

describe('shouldAdoptHealthSteps', () => {
  it('adopts the first reading of the day only if it has steps', () => {
    expect(shouldAdoptHealthSteps(null, 1200)).toBe(true);
    expect(shouldAdoptHealthSteps(null, 0)).toBe(false);
  });

  it('is strictly monotonic so delayed batches never regress live sensor steps', () => {
    expect(shouldAdoptHealthSteps({ steps: 5000, source: 'DEVICE_SENSOR' }, 5200)).toBe(true);
    expect(shouldAdoptHealthSteps({ steps: 5000, source: 'DEVICE_SENSOR' }, 5000)).toBe(false);
    expect(shouldAdoptHealthSteps({ steps: 5000, source: 'DEVICE_SENSOR' }, 4800)).toBe(false);
    expect(shouldAdoptHealthSteps({ steps: 5000, source: 'HEALTH_CONNECT' }, 5200)).toBe(true);
  });

  it('does not overwrite a higher manual entry, but takes a higher sensor value', () => {
    expect(shouldAdoptHealthSteps({ steps: 9000, source: 'MANUAL' }, 6000)).toBe(false);
    expect(shouldAdoptHealthSteps({ steps: 4000, source: 'MANUAL' }, 6000)).toBe(true);
  });
});

describe('recentStepDates', () => {
  it('returns the last 7 local dates ending in today, oldest first', () => {
    expect(recentStepDates('2026-12-04')).toEqual([
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });

  it('clamps non-positive counts to today only', () => {
    expect(recentStepDates('2026-12-04', 0)).toEqual(['2026-12-04']);
  });
});

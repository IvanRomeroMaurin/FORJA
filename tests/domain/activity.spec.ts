import { describe, expect, it } from 'vitest';
import {
  CreateCardioSessionSchema,
  ListStepsQuerySchema,
  UpdateCardioSessionSchema,
  UpsertDailyStepsSchema,
  computeCardioMetrics,
  generateUuidV7,
} from '@forja/domain';

const validSession = () => ({
  id: generateUuidV7(),
  discipline: 'TROTE' as const,
  mode: 'LIVE' as const,
  startedAt: '2026-12-04T10:00:00.000Z',
  durationSeconds: 1800,
  distanceKm: 5,
  rpe: 7,
  notes: 'Sin dolor',
});

describe('Módulo 5 — Contratos de actividad', () => {
  it('accepts a valid cardio session and defaults intervals to an empty list', () => {
    const parsed = CreateCardioSessionSchema.parse(validSession());
    expect(parsed.intervals).toEqual([]);
  });

  it('accepts intervals and rejects duplicated orderIndex', () => {
    const interval = (orderIndex: number, kind: 'EFFORT' | 'REST') => ({
      id: generateUuidV7(),
      orderIndex,
      kind,
      durationSeconds: 30,
      distanceMeters: kind === 'EFFORT' ? 100 : null,
    });
    expect(
      CreateCardioSessionSchema.safeParse({
        ...validSession(),
        discipline: 'SPRINT',
        intervals: [interval(0, 'EFFORT'), interval(1, 'REST')],
      }).success,
    ).toBe(true);
    expect(
      UpdateCardioSessionSchema.safeParse({
        ...validSession(),
        intervals: [interval(0, 'EFFORT'), interval(0, 'REST')],
      }).success,
    ).toBe(false);
  });

  it.each([
    ['unknown discipline', { discipline: 'YOGA' }],
    ['unknown mode', { mode: 'AUTO' }],
    ['zero duration', { durationSeconds: 0 }],
    ['negative distance', { distanceKm: -1 }],
    ['rpe above 10', { rpe: 11 }],
    ['non uuid id', { id: 'abc' }],
  ])('rejects %s', (_label, patch) => {
    expect(CreateCardioSessionSchema.safeParse({ ...validSession(), ...patch }).success).toBe(
      false,
    );
  });

  it('accepts null distance, rpe and notes', () => {
    expect(
      CreateCardioSessionSchema.safeParse({
        ...validSession(),
        distanceKm: null,
        rpe: null,
        notes: null,
      }).success,
    ).toBe(true);
  });

  it('validates daily steps payloads', () => {
    expect(UpsertDailyStepsSchema.safeParse({ steps: 8000, source: 'MANUAL' }).success).toBe(true);
    expect(
      UpsertDailyStepsSchema.safeParse({ steps: 8000, source: 'HEALTH_CONNECT' }).success,
    ).toBe(true);
    expect(UpsertDailyStepsSchema.safeParse({ steps: 8000, source: 'DEVICE_SENSOR' }).success).toBe(
      true,
    );
    expect(UpsertDailyStepsSchema.safeParse({ steps: 8000, source: 'DEVICE_SENSOR' }).success).toBe(
      true,
    );
    expect(UpsertDailyStepsSchema.safeParse({ steps: -1, source: 'MANUAL' }).success).toBe(false);
    expect(UpsertDailyStepsSchema.safeParse({ steps: 1.5, source: 'MANUAL' }).success).toBe(false);
    expect(UpsertDailyStepsSchema.safeParse({ steps: 10, source: 'WATCH' }).success).toBe(false);
  });

  it('validates the steps range query', () => {
    expect(ListStepsQuerySchema.safeParse({ from: '2026-12-01', to: '2026-12-07' }).success).toBe(
      true,
    );
    expect(ListStepsQuerySchema.safeParse({ from: '2026-12-07', to: '2026-12-01' }).success).toBe(
      false,
    );
    expect(ListStepsQuerySchema.safeParse({ from: '2024-01-01', to: '2026-01-01' }).success).toBe(
      false,
    );
  });
});

describe('computeCardioMetrics', () => {
  it('derives pace, speed and calories from duration, distance and weight', () => {
    const metrics = computeCardioMetrics({
      discipline: 'TROTE',
      durationSeconds: 1800,
      distanceKm: 5,
      rpe: 7,
      weightKg: 70,
    });
    expect(metrics.paceMinPerKm).toBe(6);
    expect(metrics.speedKmh).toBe(10);
    // MET moderado 8.0 × 70 kg × 0.5 h
    expect(metrics.estimatedCaloriesKcal).toBe(280);
  });

  it('returns null pace and speed without distance', () => {
    const metrics = computeCardioMetrics({
      discipline: 'CICLISMO',
      durationSeconds: 3600,
      distanceKm: null,
      weightKg: 80,
    });
    expect(metrics.paceMinPerKm).toBeNull();
    expect(metrics.speedKmh).toBeNull();
    expect(metrics.estimatedCaloriesKcal).toBe(544);
  });

  it('returns zero calories when body weight is unknown', () => {
    expect(
      computeCardioMetrics({ discipline: 'CAMINATA', durationSeconds: 600, weightKg: null })
        .estimatedCaloriesKcal,
    ).toBe(0);
  });
});

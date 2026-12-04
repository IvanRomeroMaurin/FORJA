import { describe, expect, it } from 'vitest';
import {
  CreateWorkoutSessionSchema,
  UpdateWorkoutSessionSchema,
  calculateSessionEffectiveVolume,
  generateUuidV7,
} from '@forja/domain';

describe('Módulo 4 — Contratos y volumen efectivo de sesiones de musculación', () => {
  it('calculates effective session volume excluding CALENTAMIENTO and incomplete sets', () => {
    const total = calculateSessionEffectiveVolume([
      { weightKg: 60, reps: 10, setType: 'CALENTAMIENTO', completed: true },
      { weightKg: 100, reps: 8, setType: 'EFECTIVA', completed: true },
      { weightKg: 100, reps: 6, setType: 'FALLO', completed: true },
      { weightKg: 80, reps: 10, setType: 'DROPSET', completed: true },
      { weightKg: 120, reps: 5, setType: 'EFECTIVA', completed: false },
    ]);

    expect(total).toBe(2200);
  });

  it('validates a well-formed workout session payload', () => {
    const parsed = CreateWorkoutSessionSchema.parse({
      id: generateUuidV7(),
      title: 'Empuje — Pecho, hombro y tríceps',
      startedAt: '2026-12-04T15:00:00.000Z',
      finishedAt: '2026-12-04T15:52:00.000Z',
      rpe: 8,
      notes: 'Buen ritmo',
      exercises: [
        {
          id: generateUuidV7(),
          exerciseId: generateUuidV7(),
          orderIndex: 0,
          restSeconds: 120,
          sets: [
            {
              id: generateUuidV7(),
              setNumber: 1,
              setType: 'CALENTAMIENTO',
              weightKg: 40,
              reps: 12,
              completed: true,
              completedAt: '2026-12-04T15:05:00.000Z',
            },
            {
              id: generateUuidV7(),
              setNumber: 2,
              setType: 'EFECTIVA',
              weightKg: 80,
              reps: 8,
              completed: true,
              completedAt: '2026-12-04T15:09:00.000Z',
            },
          ],
        },
      ],
    });

    expect(parsed.exercises[0]?.sets).toHaveLength(2);
    expect(parsed.rpe).toBe(8);
  });

  it('rejects finishedAt before startedAt and out-of-range weights/reps/RPE', () => {
    const baseExercise = {
      id: generateUuidV7(),
      exerciseId: generateUuidV7(),
      orderIndex: 0,
      restSeconds: 90,
      sets: [
        {
          id: generateUuidV7(),
          setNumber: 1,
          setType: 'EFECTIVA' as const,
          weightKg: 80,
          reps: 8,
          completed: true,
        },
      ],
    };

    expect(() =>
      CreateWorkoutSessionSchema.parse({
        id: generateUuidV7(),
        title: 'Sesión inválida',
        startedAt: '2026-12-04T16:00:00.000Z',
        finishedAt: '2026-12-04T15:30:00.000Z',
        exercises: [baseExercise],
      }),
    ).toThrow();

    expect(() =>
      UpdateWorkoutSessionSchema.parse({
        title: 'Peso excesivo',
        startedAt: '2026-12-04T15:00:00.000Z',
        finishedAt: '2026-12-04T15:30:00.000Z',
        rpe: 11,
        exercises: [baseExercise],
      }),
    ).toThrow();

    expect(() =>
      UpdateWorkoutSessionSchema.parse({
        title: 'Peso excesivo',
        startedAt: '2026-12-04T15:00:00.000Z',
        finishedAt: '2026-12-04T15:30:00.000Z',
        exercises: [
          {
            ...baseExercise,
            sets: [{ ...baseExercise.sets[0], weightKg: 1001 }],
          },
        ],
      }),
    ).toThrow();
  });
});

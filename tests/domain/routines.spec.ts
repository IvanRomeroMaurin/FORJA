import { describe, expect, it } from 'vitest';
import {
  CreateRoutineRequestSchema,
  DEFAULT_EXERCISES_CATALOG,
  DEFAULT_ROUTINE_TEMPLATES,
} from '@forja/domain';

describe('routines templates & Zod contracts', () => {
  it('mantiene integridad de las 3 plantillas prearmadas y sus referencias al catálogo de ejercicios', () => {
    expect(DEFAULT_ROUTINE_TEMPLATES).toHaveLength(3);

    const validExerciseIds = new Set(DEFAULT_EXERCISES_CATALOG.map((item) => item.id));
    const routineIds = new Set<string>();
    const dayIds = new Set<string>();
    const itemIds = new Set<string>();

    for (const template of DEFAULT_ROUTINE_TEMPLATES) {
      expect(routineIds.has(template.id)).toBe(false);
      routineIds.add(template.id);
      expect(template.days.length).toBeGreaterThanOrEqual(3);

      for (const day of template.days) {
        expect(dayIds.has(day.id)).toBe(false);
        dayIds.add(day.id);
        expect(day.exercises.length).toBeGreaterThanOrEqual(4);

        for (const exercise of day.exercises) {
          expect(itemIds.has(exercise.id)).toBe(false);
          itemIds.add(exercise.id);
          expect(validExerciseIds.has(exercise.exerciseId)).toBe(true);
          expect(exercise.targetRepsMax).toBeGreaterThanOrEqual(exercise.targetRepsMin);
          expect(exercise.restSeconds).toBeGreaterThanOrEqual(15);
          expect(exercise.restSeconds).toBeLessThanOrEqual(600);
        }
      }
    }
  });

  it('valida cotas de descanso, rango de repeticiones y orden único de días', () => {
    const validExerciseId = DEFAULT_EXERCISES_CATALOG[0]!.id;

    expect(
      CreateRoutineRequestSchema.safeParse({
        name: 'Mi rutina',
        days: [
          {
            name: 'Día 1',
            orderIndex: 0,
            exercises: [
              {
                exerciseId: validExerciseId,
                orderIndex: 0,
                targetSets: 3,
                targetRepsMin: 12,
                targetRepsMax: 8, // inválido: max < min
                restSeconds: 90,
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      CreateRoutineRequestSchema.safeParse({
        name: 'Mi rutina',
        days: [
          {
            name: 'Día 1',
            orderIndex: 0,
            exercises: [
              {
                exerciseId: validExerciseId,
                orderIndex: 0,
                targetSets: 3,
                targetRepsMin: 8,
                targetRepsMax: 12,
                restSeconds: 10, // inválido: < 15s
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      CreateRoutineRequestSchema.safeParse({
        name: 'Mi rutina',
        days: [
          {
            name: 'Día 1',
            orderIndex: 0,
            exercises: [
              {
                exerciseId: validExerciseId,
                orderIndex: 0,
                targetSets: 3,
                targetRepsMin: 8,
                targetRepsMax: 12,
                restSeconds: 90,
              },
            ],
          },
          {
            name: 'Día 2 duplicado',
            orderIndex: 0, // inválido: orderIndex repetido
            exercises: [
              {
                exerciseId: validExerciseId,
                orderIndex: 0,
                targetSets: 3,
                targetRepsMin: 8,
                targetRepsMax: 12,
                restSeconds: 90,
              },
            ],
          },
        ],
      }).success,
    ).toBe(false);
  });
});

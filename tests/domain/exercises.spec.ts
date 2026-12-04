import { describe, expect, it } from 'vitest';
import {
  CreateCustomExerciseRequestSchema,
  DEFAULT_EXERCISES_CATALOG,
  MUSCLE_GROUPS,
  filterExercises,
} from '@forja/domain';

describe('exercises catalog & filter', () => {
  it('mantiene integridad del catálogo inicial de 64 ejercicios y cubre los 12 grupos musculares', () => {
    expect(DEFAULT_EXERCISES_CATALOG.length).toBeGreaterThanOrEqual(60);

    const ids = new Set(DEFAULT_EXERCISES_CATALOG.map((item) => item.id));
    const slugs = new Set(DEFAULT_EXERCISES_CATALOG.map((item) => item.slug));
    expect(ids.size).toBe(DEFAULT_EXERCISES_CATALOG.length);
    expect(slugs.size).toBe(DEFAULT_EXERCISES_CATALOG.length);

    const coveredGroups = new Set(DEFAULT_EXERCISES_CATALOG.map((item) => item.primaryMuscleGroup));
    for (const group of MUSCLE_GROUPS) {
      expect(coveredGroups.has(group)).toBe(true);
    }

    for (const item of DEFAULT_EXERCISES_CATALOG) {
      expect(item.secondaryMuscleGroups.includes(item.primaryMuscleGroup)).toBe(false);
      expect(new Set(item.secondaryMuscleGroups).size).toBe(item.secondaryMuscleGroups.length);
    }
  });

  it('filtra por texto sin tildes, músculo principal o secundario, tipo y archivados', () => {
    const sample = [
      {
        name: 'Curl de bíceps con barra',
        primaryMuscleGroup: 'BICEPS' as const,
        secondaryMuscleGroups: ['ANTEBRAZOS' as const],
        exerciseType: 'AISLAMIENTO' as const,
        equipment: 'BARRA' as const,
        archivedAt: null,
      },
      {
        name: 'Dominadas pronas',
        primaryMuscleGroup: 'ESPALDA' as const,
        secondaryMuscleGroups: ['BICEPS' as const],
        exerciseType: 'COMPUESTO' as const,
        equipment: 'PESO_CORPORAL' as const,
        archivedAt: null,
      },
      {
        name: 'Remo viejo archivado',
        primaryMuscleGroup: 'ESPALDA' as const,
        secondaryMuscleGroups: [],
        exerciseType: 'COMPUESTO' as const,
        equipment: 'MAQUINA' as const,
        archivedAt: '2026-12-01T00:00:00.000Z',
      },
    ];

    expect(filterExercises(sample, { search: 'biceps' })).toHaveLength(1);
    expect(filterExercises(sample, { muscleGroup: 'BICEPS' })).toHaveLength(2);
    expect(filterExercises(sample, { muscleGroup: 'ESPALDA' })).toHaveLength(1);
    expect(filterExercises(sample, { muscleGroup: 'ESPALDA', includeArchived: true })).toHaveLength(
      2,
    );
    expect(
      filterExercises(sample, { muscleGroup: 'BICEPS', exerciseType: 'COMPUESTO' }),
    ).toHaveLength(1);
  });

  it('rechaza músculos secundarios duplicados o iguales al principal en CreateCustomExerciseRequestSchema', () => {
    expect(
      CreateCustomExerciseRequestSchema.safeParse({
        name: 'Press custom',
        primaryMuscleGroup: 'PECHO',
        secondaryMuscleGroups: ['PECHO'],
        exerciseType: 'COMPUESTO',
        equipment: 'MAQUINA',
      }).success,
    ).toBe(false);

    expect(
      CreateCustomExerciseRequestSchema.safeParse({
        name: 'Press custom',
        primaryMuscleGroup: 'PECHO',
        secondaryMuscleGroups: ['TRICEPS', 'TRICEPS'],
        exerciseType: 'COMPUESTO',
        equipment: 'MAQUINA',
      }).success,
    ).toBe(false);
  });
});

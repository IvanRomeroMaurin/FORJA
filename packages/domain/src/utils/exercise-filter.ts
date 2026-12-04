import type { EquipmentType, ExerciseType, MuscleGroup } from '../enums/training.enums';

export interface FilterableExercise {
  name: string;
  primaryMuscleGroup: MuscleGroup;
  secondaryMuscleGroups: readonly MuscleGroup[];
  exerciseType: ExerciseType;
  equipment: EquipmentType;
  archivedAt: string | Date | null;
}

export interface ExerciseFilterCriteria {
  search?: string;
  muscleGroup?: MuscleGroup;
  exerciseType?: ExerciseType;
  equipment?: EquipmentType;
  includeArchived?: boolean;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Filtra ejercicios por texto (sin distinción de tildes/mayúsculas), grupo muscular
 * (principal o secundario), tipo, equipamiento y estado de archivado.
 * Compartido entre API y SQLite offline para comportamiento idéntico.
 */
export function filterExercises<T extends FilterableExercise>(
  exercises: readonly T[],
  criteria: ExerciseFilterCriteria,
): T[] {
  const normalizedQuery = criteria.search ? normalizeSearchText(criteria.search) : '';

  return exercises.filter((exercise) => {
    if (!criteria.includeArchived && exercise.archivedAt !== null) {
      return false;
    }

    if (
      criteria.muscleGroup &&
      exercise.primaryMuscleGroup !== criteria.muscleGroup &&
      !exercise.secondaryMuscleGroups.includes(criteria.muscleGroup)
    ) {
      return false;
    }

    if (criteria.exerciseType && exercise.exerciseType !== criteria.exerciseType) {
      return false;
    }

    if (criteria.equipment && exercise.equipment !== criteria.equipment) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const normalizedName = normalizeSearchText(exercise.name);
      if (!normalizedName.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

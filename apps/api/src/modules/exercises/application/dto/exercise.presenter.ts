import type { ExerciseDto } from '@forja/domain';
import type { Exercise } from '../../domain/entities/exercise.entity';

export function toExerciseDto(exercise: Exercise): ExerciseDto {
  return {
    id: exercise.id,
    userId: exercise.userId,
    slug: exercise.slug,
    name: exercise.name,
    primaryMuscleGroup: exercise.primaryMuscleGroup,
    secondaryMuscleGroups: [...exercise.secondaryMuscleGroups],
    exerciseType: exercise.exerciseType,
    equipment: exercise.equipment,
    description: exercise.description,
    archivedAt: exercise.archivedAt ? exercise.archivedAt.toISOString() : null,
    createdAt: exercise.createdAt.toISOString(),
    updatedAt: exercise.updatedAt.toISOString(),
  };
}

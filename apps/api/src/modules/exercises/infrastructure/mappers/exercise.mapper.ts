import type { MuscleGroup } from '@forja/domain';
import type { ExerciseRow } from '../../../../database/schema';
import { Exercise } from '../../domain/entities/exercise.entity';

export class ExerciseMapper {
  static toDomain(raw: ExerciseRow, secondaryMuscleGroups: readonly MuscleGroup[]): Exercise {
    return new Exercise(
      raw.id,
      raw.userId,
      raw.slug,
      raw.name,
      raw.primaryMuscleGroup,
      secondaryMuscleGroups,
      raw.exerciseType,
      raw.equipment,
      raw.description,
      raw.archivedAt,
      raw.createdAt,
      raw.updatedAt,
    );
  }
}

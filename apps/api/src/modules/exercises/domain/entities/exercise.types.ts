import type { EquipmentType, ExerciseType, MuscleGroup } from '@forja/domain';

export interface CreateCustomExerciseInput {
  id: string;
  userId: string;
  name: string;
  primaryMuscleGroup: MuscleGroup;
  secondaryMuscleGroups: readonly MuscleGroup[];
  exerciseType: ExerciseType;
  equipment: EquipmentType;
  description: string | null;
}

export interface UpdateCustomExerciseInput {
  name?: string;
  primaryMuscleGroup?: MuscleGroup;
  secondaryMuscleGroups?: readonly MuscleGroup[];
  exerciseType?: ExerciseType;
  equipment?: EquipmentType;
  description?: string | null;
}

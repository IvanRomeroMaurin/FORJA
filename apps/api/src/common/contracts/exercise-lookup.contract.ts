import type { EquipmentType, ExerciseType, MuscleGroup } from '@forja/domain';

export const EXERCISE_LOOKUP_CONTRACT = Symbol('EXERCISE_LOOKUP_CONTRACT');

export interface ExerciseSummary {
  id: string;
  userId: string | null;
  name: string;
  primaryMuscleGroup: MuscleGroup;
  exerciseType: ExerciseType;
  equipment: EquipmentType;
  archivedAt: Date | null;
}

export interface IExerciseLookupContract {
  findVisibleByIds(actorUserId: string, exerciseIds: readonly string[]): Promise<ExerciseSummary[]>;
}

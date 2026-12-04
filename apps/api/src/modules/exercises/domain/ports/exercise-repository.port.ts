import type { Exercise } from '../entities/exercise.entity';
import type {
  CreateCustomExerciseInput,
  UpdateCustomExerciseInput,
} from '../entities/exercise.types';

export const EXERCISE_REPOSITORY = Symbol('EXERCISE_REPOSITORY');

export interface IExerciseRepository {
  findById(id: string): Promise<Exercise | null>;
  findVisibleForUser(actorUserId: string): Promise<Exercise[]>;
  findVisibleByIds(actorUserId: string, ids: readonly string[]): Promise<Exercise[]>;
  createCustom(input: CreateCustomExerciseInput): Promise<Exercise>;
  updateCustom(id: string, input: UpdateCustomExerciseInput, updatedAt: Date): Promise<Exercise>;
  archiveCustom(id: string, archivedAt: Date): Promise<Exercise>;
}

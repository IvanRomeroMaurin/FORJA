import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { MuscleGroup } from '@forja/domain';
import { DatabaseService } from '../../../../database/database.service';
import { type ExerciseRow, exerciseSecondaryMuscles, exercises } from '../../../../database/schema';
import type { Exercise } from '../../domain/entities/exercise.entity';
import type {
  CreateCustomExerciseInput,
  UpdateCustomExerciseInput,
} from '../../domain/entities/exercise.types';
import type { IExerciseRepository } from '../../domain/ports/exercise-repository.port';
import { ExerciseMapper } from '../mappers/exercise.mapper';

@Injectable()
export class DrizzleExerciseRepository implements IExerciseRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(id: string): Promise<Exercise | null> {
    const [row] = await this.database.db
      .select()
      .from(exercises)
      .where(eq(exercises.id, id))
      .limit(1);

    if (!row) {
      return null;
    }

    const secondaries = await this.loadSecondariesMap([row.id]);
    return ExerciseMapper.toDomain(row, secondaries.get(row.id) ?? []);
  }

  async findVisibleForUser(actorUserId: string): Promise<Exercise[]> {
    const rows = await this.database.db
      .select()
      .from(exercises)
      .where(or(isNull(exercises.userId), eq(exercises.userId, actorUserId)))
      .orderBy(asc(exercises.name));

    return this.hydrateMany(rows);
  }

  async findVisibleByIds(actorUserId: string, ids: readonly string[]): Promise<Exercise[]> {
    if (ids.length === 0) {
      return [];
    }

    const rows = await this.database.db
      .select()
      .from(exercises)
      .where(
        and(
          inArray(exercises.id, [...ids]),
          or(isNull(exercises.userId), eq(exercises.userId, actorUserId)),
        ),
      );

    return this.hydrateMany(rows);
  }

  async createCustom(input: CreateCustomExerciseInput): Promise<Exercise> {
    const [row] = await this.database.db
      .insert(exercises)
      .values({
        id: input.id,
        userId: input.userId,
        slug: null,
        name: input.name,
        primaryMuscleGroup: input.primaryMuscleGroup,
        exerciseType: input.exerciseType,
        equipment: input.equipment,
        description: input.description,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir el ejercicio personalizado en PostgreSQL.');
    }

    if (input.secondaryMuscleGroups.length > 0) {
      await this.database.db.insert(exerciseSecondaryMuscles).values(
        input.secondaryMuscleGroups.map((muscleGroup) => ({
          exerciseId: row.id,
          muscleGroup,
        })),
      );
    }

    return ExerciseMapper.toDomain(row, input.secondaryMuscleGroups);
  }

  async updateCustom(
    id: string,
    input: UpdateCustomExerciseInput,
    updatedAt: Date,
  ): Promise<Exercise> {
    const [row] = await this.database.db
      .update(exercises)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.primaryMuscleGroup !== undefined
          ? { primaryMuscleGroup: input.primaryMuscleGroup }
          : {}),
        ...(input.exerciseType !== undefined ? { exerciseType: input.exerciseType } : {}),
        ...(input.equipment !== undefined ? { equipment: input.equipment } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updatedAt,
      })
      .where(eq(exercises.id, id))
      .returning();

    if (!row) {
      throw new Error('No se encontró el ejercicio personalizado para actualizar.');
    }

    if (input.secondaryMuscleGroups !== undefined) {
      await this.database.db
        .delete(exerciseSecondaryMuscles)
        .where(eq(exerciseSecondaryMuscles.exerciseId, id));

      if (input.secondaryMuscleGroups.length > 0) {
        await this.database.db.insert(exerciseSecondaryMuscles).values(
          input.secondaryMuscleGroups.map((muscleGroup) => ({
            exerciseId: id,
            muscleGroup,
          })),
        );
      }

      return ExerciseMapper.toDomain(row, input.secondaryMuscleGroups);
    }

    const secondaries = await this.loadSecondariesMap([id]);
    return ExerciseMapper.toDomain(row, secondaries.get(id) ?? []);
  }

  async archiveCustom(id: string, archivedAt: Date): Promise<Exercise> {
    const [row] = await this.database.db
      .update(exercises)
      .set({ archivedAt, updatedAt: archivedAt })
      .where(eq(exercises.id, id))
      .returning();

    if (!row) {
      throw new Error('No se encontró el ejercicio personalizado para archivar.');
    }

    const secondaries = await this.loadSecondariesMap([id]);
    return ExerciseMapper.toDomain(row, secondaries.get(id) ?? []);
  }

  private async hydrateMany(rows: ExerciseRow[]): Promise<Exercise[]> {
    if (rows.length === 0) {
      return [];
    }
    const secondaries = await this.loadSecondariesMap(rows.map((row) => row.id));
    return rows.map((row) => ExerciseMapper.toDomain(row, secondaries.get(row.id) ?? []));
  }

  private async loadSecondariesMap(ids: string[]): Promise<Map<string, MuscleGroup[]>> {
    const map = new Map<string, MuscleGroup[]>();
    if (ids.length === 0) {
      return map;
    }

    const rows = await this.database.db
      .select()
      .from(exerciseSecondaryMuscles)
      .where(inArray(exerciseSecondaryMuscles.exerciseId, ids));

    for (const row of rows) {
      const list = map.get(row.exerciseId) ?? [];
      list.push(row.muscleGroup);
      map.set(row.exerciseId, list);
    }

    return map;
  }
}

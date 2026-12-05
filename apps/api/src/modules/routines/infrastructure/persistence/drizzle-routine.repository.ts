import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import {
  type RoutineDayExerciseRow,
  type RoutineDayRow,
  type RoutineRow,
  routineDayExercises,
  routineDays,
  routines,
} from '../../../../database/schema';
import type { Routine } from '../../domain/entities/routine.entity';
import type {
  CreateRoutineRecordInput,
  PersistRoutineDayInput,
  UpdateRoutineRecordInput,
} from '../../domain/entities/routine.types';
import type { IRoutineRepository } from '../../domain/ports/routine-repository.port';
import { RoutineMapper } from '../mappers/routine.mapper';

@Injectable()
export class DrizzleRoutineRepository implements IRoutineRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(id: string): Promise<Routine | null> {
    const [row] = await this.database.db
      .select()
      .from(routines)
      .where(eq(routines.id, id))
      .limit(1);

    if (!row) {
      return null;
    }

    const hydrated = await this.hydrateMany([row]);
    return hydrated[0] ?? null;
  }

  async findVisibleForUser(actorUserId: string): Promise<Routine[]> {
    const rows = await this.database.db
      .select()
      .from(routines)
      .where(or(eq(routines.isTemplate, true), eq(routines.userId, actorUserId)))
      .orderBy(desc(routines.isActive), asc(routines.isTemplate), asc(routines.name));

    return this.hydrateMany(rows);
  }

  async findActiveByUserId(userId: string): Promise<Routine | null> {
    const [row] = await this.database.db
      .select()
      .from(routines)
      .where(
        and(eq(routines.userId, userId), eq(routines.isActive, true), isNull(routines.archivedAt)),
      )
      .limit(1);

    if (!row) {
      return null;
    }

    const hydrated = await this.hydrateMany([row]);
    return hydrated[0] ?? null;
  }

  async create(input: CreateRoutineRecordInput): Promise<Routine> {
    const [row] = await this.database.db
      .insert(routines)
      .values({
        id: input.id,
        userId: input.userId,
        slug: null,
        name: input.name,
        description: input.description,
        isTemplate: false,
        isActive: input.isActive,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir la rutina en PostgreSQL.');
    }

    await this.insertDaysTree(row.id, input.days);

    const hydrated = await this.hydrateMany([row]);
    if (!hydrated[0]) {
      throw new Error('No se pudo cargar la rutina recién creada.');
    }
    return hydrated[0];
  }

  async update(id: string, input: UpdateRoutineRecordInput, updatedAt: Date): Promise<Routine> {
    const [row] = await this.database.db
      .update(routines)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        updatedAt,
      })
      .where(eq(routines.id, id))
      .returning();

    if (!row) {
      throw new Error('No se encontró la rutina para actualizar.');
    }

    if (input.days !== undefined) {
      await this.database.db.delete(routineDays).where(eq(routineDays.routineId, id));
      await this.insertDaysTree(id, input.days);
    }

    const hydrated = await this.hydrateMany([row]);
    if (!hydrated[0]) {
      throw new Error('No se pudo cargar la rutina actualizada.');
    }
    return hydrated[0];
  }

  async deactivateAllForUser(userId: string, updatedAt: Date): Promise<void> {
    await this.database.db
      .update(routines)
      .set({ isActive: false, updatedAt })
      .where(and(eq(routines.userId, userId), eq(routines.isActive, true)));
  }

  async setActive(id: string, updatedAt: Date): Promise<Routine> {
    const [row] = await this.database.db
      .update(routines)
      .set({ isActive: true, updatedAt })
      .where(eq(routines.id, id))
      .returning();

    if (!row) {
      throw new Error('No se encontró la rutina para activar.');
    }

    const hydrated = await this.hydrateMany([row]);
    if (!hydrated[0]) {
      throw new Error('No se pudo cargar la rutina activada.');
    }
    return hydrated[0];
  }

  async archive(id: string, archivedAt: Date): Promise<Routine> {
    const [row] = await this.database.db
      .update(routines)
      .set({ archivedAt, isActive: false, updatedAt: archivedAt })
      .where(eq(routines.id, id))
      .returning();

    if (!row) {
      throw new Error('No se encontró la rutina para archivar.');
    }

    const hydrated = await this.hydrateMany([row]);
    if (!hydrated[0]) {
      throw new Error('No se pudo cargar la rutina archivada.');
    }
    return hydrated[0];
  }

  private async insertDaysTree(
    routineId: string,
    days: readonly PersistRoutineDayInput[],
  ): Promise<void> {
    for (const day of days) {
      await this.database.db.insert(routineDays).values({
        id: day.id,
        routineId,
        name: day.name,
        orderIndex: day.orderIndex,
        scheduledWeekday: day.scheduledWeekday,
      });

      if (day.exercises.length > 0) {
        await this.database.db.insert(routineDayExercises).values(
          day.exercises.map((exercise) => ({
            id: exercise.id,
            routineDayId: day.id,
            exerciseId: exercise.exerciseId,
            orderIndex: exercise.orderIndex,
            targetSets: exercise.targetSets,
            targetRepsMin: exercise.targetRepsMin,
            targetRepsMax: exercise.targetRepsMax,
            restSeconds: exercise.restSeconds,
            notes: exercise.notes,
          })),
        );
      }
    }
  }

  private async hydrateMany(routineRows: RoutineRow[]): Promise<Routine[]> {
    if (routineRows.length === 0) {
      return [];
    }

    const routineIds = routineRows.map((row) => row.id);
    const dayRows = await this.database.db
      .select()
      .from(routineDays)
      .where(inArray(routineDays.routineId, routineIds));

    const daysByRoutineId = new Map<string, RoutineDayRow[]>();
    for (const dayRow of dayRows) {
      const list = daysByRoutineId.get(dayRow.routineId) ?? [];
      list.push(dayRow);
      daysByRoutineId.set(dayRow.routineId, list);
    }

    const exercisesByDayId = new Map<string, RoutineDayExerciseRow[]>();
    if (dayRows.length > 0) {
      const dayIds = dayRows.map((day) => day.id);
      const exerciseRows = await this.database.db
        .select()
        .from(routineDayExercises)
        .where(inArray(routineDayExercises.routineDayId, dayIds));

      for (const exRow of exerciseRows) {
        const list = exercisesByDayId.get(exRow.routineDayId) ?? [];
        list.push(exRow);
        exercisesByDayId.set(exRow.routineDayId, list);
      }
    }

    return routineRows.map((row) =>
      RoutineMapper.toDomain(row, daysByRoutineId.get(row.id) ?? [], exercisesByDayId),
    );
  }
}

import { Injectable } from '@nestjs/common';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type { SetType } from '@forja/domain';
import { DatabaseService } from '../../../../database/database.service';
import {
  type WorkoutSessionExerciseRow,
  type WorkoutSessionRow,
  type WorkoutSetRow,
  personalRecords,
  workoutSessionExercises,
  workoutSessions,
  workoutSets,
} from '../../../../database/schema';
import type { PersonalRecordEntity } from '../../domain/entities/personal-record.entity';
import type { WorkoutSessionEntity } from '../../domain/entities/workout-session.entity';
import type {
  HistoricalExerciseSet,
  IWorkoutRepository,
  LastExercisePerformanceRecord,
  SaveWorkoutSessionRecord,
  UpsertPersonalRecordInput,
} from '../../domain/ports/workout-repository.port';
import {
  mapPersonalRecordRow,
  mapWorkoutSessionExerciseRow,
  mapWorkoutSessionRow,
  mapWorkoutSetRow,
} from '../mappers/workout.mapper';

@Injectable()
export class DrizzleWorkoutRepository implements IWorkoutRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(sessionId: string): Promise<WorkoutSessionEntity | null> {
    const [row] = await this.database.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.id, sessionId))
      .limit(1);

    if (!row) {
      return null;
    }

    const [hydrated] = await this.hydrateSessions([row]);
    return hydrated ?? null;
  }

  async listByUser(userId: string, limit: number, offset: number): Promise<WorkoutSessionEntity[]> {
    const rows = await this.database.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, userId))
      .orderBy(desc(workoutSessions.finishedAt))
      .limit(limit)
      .offset(offset);

    if (rows.length === 0) {
      return [];
    }

    return this.hydrateSessions(rows);
  }

  async create(record: SaveWorkoutSessionRecord): Promise<WorkoutSessionEntity> {
    await this.database.db.insert(workoutSessions).values({
      id: record.id,
      userId: record.userId,
      routineId: record.routineId,
      routineDayId: record.routineDayId,
      title: record.title,
      startedAt: record.startedAt,
      finishedAt: record.finishedAt,
      durationMinutes: record.durationMinutes,
      rpe: record.rpe,
      bodyWeightKgSnapshot:
        record.bodyWeightKgSnapshot !== null ? record.bodyWeightKgSnapshot.toFixed(2) : null,
      totalEffectiveVolumeKg: record.totalEffectiveVolumeKg.toFixed(2),
      estimatedCaloriesKcal: record.estimatedCaloriesKcal,
      notes: record.notes,
    });

    await this.insertExercisesAndSets(record.id, record.exercises);

    const created = await this.findById(record.id);
    if (!created) {
      throw new Error(`No se pudo releer la sesión recién creada (${record.id}).`);
    }
    return created;
  }

  async update(record: SaveWorkoutSessionRecord): Promise<WorkoutSessionEntity> {
    await this.database.db
      .update(workoutSessions)
      .set({
        title: record.title,
        startedAt: record.startedAt,
        finishedAt: record.finishedAt,
        durationMinutes: record.durationMinutes,
        rpe: record.rpe,
        bodyWeightKgSnapshot:
          record.bodyWeightKgSnapshot !== null ? record.bodyWeightKgSnapshot.toFixed(2) : null,
        totalEffectiveVolumeKg: record.totalEffectiveVolumeKg.toFixed(2),
        estimatedCaloriesKcal: record.estimatedCaloriesKcal,
        notes: record.notes,
        updatedAt: new Date(),
      })
      .where(eq(workoutSessions.id, record.id));

    await this.database.db
      .delete(workoutSessionExercises)
      .where(eq(workoutSessionExercises.workoutSessionId, record.id));

    await this.insertExercisesAndSets(record.id, record.exercises);

    const updated = await this.findById(record.id);
    if (!updated) {
      throw new Error(`No se pudo releer la sesión actualizada (${record.id}).`);
    }
    return updated;
  }

  async deleteById(sessionId: string): Promise<void> {
    await this.database.db.delete(workoutSessions).where(eq(workoutSessions.id, sessionId));
  }

  async listPersonalRecordsByUser(
    userId: string,
    exerciseIds?: readonly string[],
  ): Promise<PersonalRecordEntity[]> {
    const conditions = [eq(personalRecords.userId, userId)];
    if (exerciseIds && exerciseIds.length > 0) {
      conditions.push(inArray(personalRecords.exerciseId, [...exerciseIds]));
    }

    const rows = await this.database.db
      .select()
      .from(personalRecords)
      .where(and(...conditions))
      .orderBy(desc(personalRecords.achievedAt));

    return rows.map(mapPersonalRecordRow);
  }

  async listSetsByUserAndExercises(
    userId: string,
    exerciseIds: readonly string[],
  ): Promise<HistoricalExerciseSet[]> {
    if (exerciseIds.length === 0) {
      return [];
    }

    const rows = await this.database.db
      .select({
        setId: workoutSets.id,
        exerciseId: workoutSessionExercises.exerciseId,
        workoutSessionId: workoutSessions.id,
        achievedAt: workoutSessions.finishedAt,
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
        setType: workoutSets.setType,
        completed: workoutSets.completed,
      })
      .from(workoutSets)
      .innerJoin(
        workoutSessionExercises,
        eq(workoutSets.workoutSessionExerciseId, workoutSessionExercises.id),
      )
      .innerJoin(workoutSessions, eq(workoutSessionExercises.workoutSessionId, workoutSessions.id))
      .where(
        and(
          eq(workoutSessions.userId, userId),
          inArray(workoutSessionExercises.exerciseId, [...exerciseIds]),
        ),
      )
      .orderBy(asc(workoutSessions.finishedAt), asc(workoutSets.setNumber));

    return rows.map((row) => ({
      setId: row.setId,
      exerciseId: row.exerciseId,
      workoutSessionId: row.workoutSessionId,
      achievedAt: row.achievedAt,
      weightKg: Number(row.weightKg),
      reps: row.reps,
      setType: row.setType as SetType,
      completed: row.completed,
    }));
  }

  async replacePersonalRecordsForExercises(
    userId: string,
    exerciseIds: readonly string[],
    records: readonly UpsertPersonalRecordInput[],
  ): Promise<void> {
    if (exerciseIds.length === 0) {
      return;
    }

    await this.database.db
      .delete(personalRecords)
      .where(
        and(
          eq(personalRecords.userId, userId),
          inArray(personalRecords.exerciseId, [...exerciseIds]),
        ),
      );

    if (records.length === 0) {
      return;
    }

    await this.database.db.insert(personalRecords).values(
      records.map((rec) => ({
        id: rec.id,
        userId: rec.userId,
        exerciseId: rec.exerciseId,
        recordType: rec.recordType,
        value: rec.value.toFixed(2),
        workoutSetId: rec.workoutSetId,
        workoutSessionId: rec.workoutSessionId,
        achievedAt: rec.achievedAt,
        updatedAt: new Date(),
      })),
    );
  }

  async findLastPerformanceForExercise(
    userId: string,
    exerciseId: string,
  ): Promise<LastExercisePerformanceRecord | null> {
    const [latest] = await this.database.db
      .select({
        sessionExerciseId: workoutSessionExercises.id,
        workoutSessionId: workoutSessions.id,
        finishedAt: workoutSessions.finishedAt,
      })
      .from(workoutSessionExercises)
      .innerJoin(workoutSessions, eq(workoutSessionExercises.workoutSessionId, workoutSessions.id))
      .where(
        and(eq(workoutSessions.userId, userId), eq(workoutSessionExercises.exerciseId, exerciseId)),
      )
      .orderBy(desc(workoutSessions.finishedAt))
      .limit(1);

    if (!latest) {
      return null;
    }

    const sets = await this.database.db
      .select()
      .from(workoutSets)
      .where(
        and(
          eq(workoutSets.workoutSessionExerciseId, latest.sessionExerciseId),
          eq(workoutSets.completed, true),
        ),
      )
      .orderBy(asc(workoutSets.setNumber));

    return {
      exerciseId,
      workoutSessionId: latest.workoutSessionId,
      finishedAt: latest.finishedAt,
      sets: sets.map((s) => ({
        setNumber: s.setNumber,
        setType: s.setType as SetType,
        weightKg: Number(s.weightKg),
        reps: s.reps,
      })),
    };
  }

  private async insertExercisesAndSets(
    sessionId: string,
    exercises: SaveWorkoutSessionRecord['exercises'],
  ): Promise<void> {
    if (exercises.length === 0) {
      return;
    }

    await this.database.db.insert(workoutSessionExercises).values(
      exercises.map((ex) => ({
        id: ex.id,
        workoutSessionId: sessionId,
        exerciseId: ex.exerciseId,
        orderIndex: ex.orderIndex,
        restSeconds: ex.restSeconds,
        notes: ex.notes,
      })),
    );

    const setValues = exercises.flatMap((ex) =>
      ex.sets.map((s) => ({
        id: s.id,
        workoutSessionExerciseId: ex.id,
        setNumber: s.setNumber,
        setType: s.setType,
        weightKg: s.weightKg.toFixed(2),
        reps: s.reps,
        completed: s.completed,
        completedAt: s.completedAt,
      })),
    );

    if (setValues.length > 0) {
      await this.database.db.insert(workoutSets).values(setValues);
    }
  }

  private async hydrateSessions(rows: WorkoutSessionRow[]): Promise<WorkoutSessionEntity[]> {
    const sessionIds = rows.map((row) => row.id);
    const exerciseRows = await this.database.db
      .select()
      .from(workoutSessionExercises)
      .where(inArray(workoutSessionExercises.workoutSessionId, sessionIds))
      .orderBy(asc(workoutSessionExercises.orderIndex));

    const exerciseRowIds = exerciseRows.map((row) => row.id);
    const setRows: WorkoutSetRow[] =
      exerciseRowIds.length > 0
        ? await this.database.db
            .select()
            .from(workoutSets)
            .where(inArray(workoutSets.workoutSessionExerciseId, exerciseRowIds))
            .orderBy(asc(workoutSets.setNumber))
        : [];

    const setsByExerciseRowId = new Map<string, WorkoutSetRow[]>();
    for (const setRow of setRows) {
      const list = setsByExerciseRowId.get(setRow.workoutSessionExerciseId) ?? [];
      list.push(setRow);
      setsByExerciseRowId.set(setRow.workoutSessionExerciseId, list);
    }

    const exercisesBySessionId = new Map<string, WorkoutSessionExerciseRow[]>();
    for (const exRow of exerciseRows) {
      const list = exercisesBySessionId.get(exRow.workoutSessionId) ?? [];
      list.push(exRow);
      exercisesBySessionId.set(exRow.workoutSessionId, list);
    }

    return rows.map((row) => {
      const exList = (exercisesBySessionId.get(row.id) ?? []).map((exRow) => {
        const mappedSets = (setsByExerciseRowId.get(exRow.id) ?? []).map(mapWorkoutSetRow);
        return mapWorkoutSessionExerciseRow(exRow, mappedSets);
      });
      return mapWorkoutSessionRow(row, exList);
    });
  }
}

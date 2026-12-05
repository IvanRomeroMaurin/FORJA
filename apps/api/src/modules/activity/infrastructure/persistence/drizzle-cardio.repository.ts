import { Injectable } from '@nestjs/common';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { cardioIntervals, cardioSessions } from '../../../../database/schema';
import type { CardioSessionEntity } from '../../domain/entities/cardio-session.entity';
import type {
  ICardioRepository,
  SaveCardioSessionRecord,
} from '../../domain/ports/cardio-repository.port';
import { mapCardioIntervalRow, mapCardioSessionRow } from '../mappers/activity.mapper';

@Injectable()
export class DrizzleCardioRepository implements ICardioRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(sessionId: string): Promise<CardioSessionEntity | null> {
    const [row] = await this.database.db
      .select()
      .from(cardioSessions)
      .where(eq(cardioSessions.id, sessionId))
      .limit(1);
    if (!row) {
      return null;
    }
    const [hydrated] = await this.hydrate([row]);
    return hydrated ?? null;
  }

  async listByUser(userId: string, limit: number, offset: number): Promise<CardioSessionEntity[]> {
    const rows = await this.database.db
      .select()
      .from(cardioSessions)
      .where(eq(cardioSessions.userId, userId))
      .orderBy(desc(cardioSessions.startedAt))
      .limit(limit)
      .offset(offset);
    return rows.length === 0 ? [] : this.hydrate(rows);
  }

  async create(record: SaveCardioSessionRecord): Promise<CardioSessionEntity> {
    await this.database.db.insert(cardioSessions).values({
      id: record.id,
      userId: record.userId,
      ...this.toSessionColumns(record),
    });
    await this.insertIntervals(record);
    return this.reload(record.id);
  }

  async update(record: SaveCardioSessionRecord): Promise<CardioSessionEntity> {
    await this.database.db
      .update(cardioSessions)
      .set({ ...this.toSessionColumns(record), updatedAt: new Date() })
      .where(eq(cardioSessions.id, record.id));
    await this.database.db
      .delete(cardioIntervals)
      .where(eq(cardioIntervals.cardioSessionId, record.id));
    await this.insertIntervals(record);
    return this.reload(record.id);
  }

  async deleteById(sessionId: string): Promise<void> {
    await this.database.db.delete(cardioSessions).where(eq(cardioSessions.id, sessionId));
  }

  private toSessionColumns(record: SaveCardioSessionRecord) {
    return {
      discipline: record.discipline,
      mode: record.mode,
      startedAt: record.startedAt,
      durationSeconds: record.durationSeconds,
      distanceKm: record.distanceKm !== null ? record.distanceKm.toFixed(2) : null,
      rpe: record.rpe,
      bodyWeightKgSnapshot:
        record.bodyWeightKgSnapshot !== null ? record.bodyWeightKgSnapshot.toFixed(2) : null,
      estimatedCaloriesKcal: record.estimatedCaloriesKcal,
      notes: record.notes,
      routePoints: record.routePoints.length > 0 ? [...record.routePoints] : null,
    };
  }

  private async insertIntervals(record: SaveCardioSessionRecord): Promise<void> {
    if (record.intervals.length === 0) {
      return;
    }
    await this.database.db.insert(cardioIntervals).values(
      record.intervals.map((interval) => ({
        id: interval.id,
        cardioSessionId: record.id,
        orderIndex: interval.orderIndex,
        kind: interval.kind,
        durationSeconds: interval.durationSeconds,
        distanceMeters: interval.distanceMeters,
      })),
    );
  }

  private async reload(sessionId: string): Promise<CardioSessionEntity> {
    const session = await this.findById(sessionId);
    if (!session) {
      throw new Error(`No se pudo releer la sesión de cardio (${sessionId}).`);
    }
    return session;
  }

  private async hydrate(
    rows: Array<typeof cardioSessions.$inferSelect>,
  ): Promise<CardioSessionEntity[]> {
    const intervalRows = await this.database.db
      .select()
      .from(cardioIntervals)
      .where(
        inArray(
          cardioIntervals.cardioSessionId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(cardioIntervals.orderIndex));

    return rows.map((row) =>
      mapCardioSessionRow(
        row,
        intervalRows.filter((i) => i.cardioSessionId === row.id).map(mapCardioIntervalRow),
      ),
    );
  }
}

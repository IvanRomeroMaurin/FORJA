import { Injectable } from '@nestjs/common';
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { dailyStepLogs } from '../../../../database/schema';
import type { DailyStepLogEntity } from '../../domain/entities/daily-step-log.entity';
import type {
  IStepLogRepository,
  UpsertDailyStepLogRecord,
} from '../../domain/ports/step-log-repository.port';
import { mapDailyStepLogRow } from '../mappers/activity.mapper';

@Injectable()
export class DrizzleStepLogRepository implements IStepLogRepository {
  constructor(private readonly database: DatabaseService) {}

  async upsert(record: UpsertDailyStepLogRecord): Promise<DailyStepLogEntity> {
    const values = {
      steps: record.steps,
      source: record.source,
      distanceKm: record.distanceKm.toFixed(2),
      estimatedCaloriesKcal: record.estimatedCaloriesKcal,
    };
    // El índice único (user_id, date) hace atómico el upsert aunque lleguen dos PUT concurrentes.
    const [row] = await this.database.db
      .insert(dailyStepLogs)
      .values({ userId: record.userId, date: record.date, ...values })
      .onConflictDoUpdate({
        target: [dailyStepLogs.userId, dailyStepLogs.date],
        set: { ...values, updatedAt: new Date() },
      })
      .returning();
    if (!row) {
      throw new Error(`No se pudo guardar el registro de pasos (${record.date}).`);
    }
    return mapDailyStepLogRow(row);
  }

  async listByRange(userId: string, from: string, to: string): Promise<DailyStepLogEntity[]> {
    const rows = await this.database.db
      .select()
      .from(dailyStepLogs)
      .where(
        and(
          eq(dailyStepLogs.userId, userId),
          gte(dailyStepLogs.date, from),
          lte(dailyStepLogs.date, to),
        ),
      )
      .orderBy(asc(dailyStepLogs.date));
    return rows.map(mapDailyStepLogRow);
  }
}

import { Injectable } from '@nestjs/common';
import { count, desc, eq } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { bodyWeightLogs } from '../../../../database/schema';
import type { BodyWeightLog } from '../../domain/entities/body-weight-log.entity';
import type { CreateBodyWeightLogInput } from '../../domain/entities/profile.types';
import type { IBodyWeightLogRepository } from '../../domain/ports/body-weight-log-repository.port';
import { BodyWeightLogMapper } from '../mappers/body-weight-log.mapper';

@Injectable()
export class DrizzleBodyWeightLogRepository implements IBodyWeightLogRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(id: string): Promise<BodyWeightLog | null> {
    const [row] = await this.database.db
      .select()
      .from(bodyWeightLogs)
      .where(eq(bodyWeightLogs.id, id))
      .limit(1);
    return row ? BodyWeightLogMapper.toDomain(row) : null;
  }

  async findLatestByUserId(userId: string): Promise<BodyWeightLog | null> {
    const [row] = await this.database.db
      .select()
      .from(bodyWeightLogs)
      .where(eq(bodyWeightLogs.userId, userId))
      .orderBy(desc(bodyWeightLogs.recordedAt), desc(bodyWeightLogs.createdAt))
      .limit(1);
    return row ? BodyWeightLogMapper.toDomain(row) : null;
  }

  async findAllByUserId(userId: string): Promise<BodyWeightLog[]> {
    const rows = await this.database.db
      .select()
      .from(bodyWeightLogs)
      .where(eq(bodyWeightLogs.userId, userId))
      .orderBy(desc(bodyWeightLogs.recordedAt), desc(bodyWeightLogs.createdAt));
    return rows.map((row) => BodyWeightLogMapper.toDomain(row));
  }

  async countByUserId(userId: string): Promise<number> {
    const [result] = await this.database.db
      .select({ total: count() })
      .from(bodyWeightLogs)
      .where(eq(bodyWeightLogs.userId, userId));
    return Number(result?.total ?? 0);
  }

  async create(input: CreateBodyWeightLogInput): Promise<BodyWeightLog> {
    const [row] = await this.database.db
      .insert(bodyWeightLogs)
      .values({
        id: input.id,
        userId: input.userId,
        weightKg: input.weightKg.toFixed(2),
        recordedAt: input.recordedAt,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir el registro de peso corporal.');
    }

    return BodyWeightLogMapper.toDomain(row);
  }

  async deleteById(id: string): Promise<void> {
    await this.database.db.delete(bodyWeightLogs).where(eq(bodyWeightLogs.id, id));
  }
}

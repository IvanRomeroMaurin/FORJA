import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { userPreferences } from '../../../../database/schema';
import type {
  CreateUserPreferencesInput,
  UpdateUserPreferencesInput,
} from '../../domain/entities/profile.types';
import type { UserPreferences } from '../../domain/entities/user-preferences.entity';
import type { IUserPreferencesRepository } from '../../domain/ports/user-preferences-repository.port';
import { UserPreferencesMapper } from '../mappers/user-preferences.mapper';

@Injectable()
export class DrizzleUserPreferencesRepository implements IUserPreferencesRepository {
  constructor(private readonly database: DatabaseService) {}

  async findByUserId(userId: string): Promise<UserPreferences | null> {
    const [row] = await this.database.db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);
    return row ? UserPreferencesMapper.toDomain(row) : null;
  }

  async create(input: CreateUserPreferencesInput): Promise<UserPreferences> {
    const [row] = await this.database.db
      .insert(userPreferences)
      .values({
        userId: input.userId,
        weightUnit: input.weightUnit,
        distanceUnit: input.distanceUnit,
        dailyStepGoal: input.dailyStepGoal,
        weeklyWorkoutDaysGoal: input.weeklyWorkoutDaysGoal,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudieron persistir las preferencias del usuario.');
    }

    return UserPreferencesMapper.toDomain(row);
  }

  async update(
    userId: string,
    input: UpdateUserPreferencesInput,
    updatedAt: Date,
  ): Promise<UserPreferences> {
    const [row] = await this.database.db
      .update(userPreferences)
      .set({
        ...(input.weightUnit !== undefined ? { weightUnit: input.weightUnit } : {}),
        ...(input.distanceUnit !== undefined ? { distanceUnit: input.distanceUnit } : {}),
        ...(input.dailyStepGoal !== undefined ? { dailyStepGoal: input.dailyStepGoal } : {}),
        ...(input.weeklyWorkoutDaysGoal !== undefined
          ? { weeklyWorkoutDaysGoal: input.weeklyWorkoutDaysGoal }
          : {}),
        updatedAt,
      })
      .where(eq(userPreferences.userId, userId))
      .returning();

    if (!row) {
      throw new Error('No se encontraron las preferencias del usuario para actualizar.');
    }

    return UserPreferencesMapper.toDomain(row);
  }
}

import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { userProfiles } from '../../../../database/schema';
import type {
  CreateUserProfileInput,
  UpdateUserProfileInput,
} from '../../domain/entities/profile.types';
import type { UserProfile } from '../../domain/entities/user-profile.entity';
import type { IUserProfileRepository } from '../../domain/ports/user-profile-repository.port';
import { UserProfileMapper } from '../mappers/user-profile.mapper';

@Injectable()
export class DrizzleUserProfileRepository implements IUserProfileRepository {
  constructor(private readonly database: DatabaseService) {}

  async findByUserId(userId: string): Promise<UserProfile | null> {
    const [row] = await this.database.db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);
    return row ? UserProfileMapper.toDomain(row) : null;
  }

  async create(input: CreateUserProfileInput): Promise<UserProfile> {
    const [row] = await this.database.db
      .insert(userProfiles)
      .values({
        userId: input.userId,
        birthDate: input.birthDate,
        biologicalSex: input.biologicalSex,
        heightCm: input.heightCm,
        activityLevel: input.activityLevel,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir el perfil biométrico en PostgreSQL.');
    }

    return UserProfileMapper.toDomain(row);
  }

  async update(
    userId: string,
    input: UpdateUserProfileInput,
    updatedAt: Date,
  ): Promise<UserProfile> {
    const [row] = await this.database.db
      .update(userProfiles)
      .set({
        ...(input.birthDate !== undefined ? { birthDate: input.birthDate } : {}),
        ...(input.biologicalSex !== undefined ? { biologicalSex: input.biologicalSex } : {}),
        ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
        ...(input.activityLevel !== undefined ? { activityLevel: input.activityLevel } : {}),
        updatedAt,
      })
      .where(eq(userProfiles.userId, userId))
      .returning();

    if (!row) {
      throw new Error('No se encontró el perfil biométrico para actualizar.');
    }

    return UserProfileMapper.toDomain(row);
  }
}

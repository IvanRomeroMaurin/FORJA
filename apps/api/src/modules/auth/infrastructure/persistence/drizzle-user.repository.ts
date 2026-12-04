import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseService } from '../../../../database/database.service';
import { users } from '../../../../database/schema';
import type { CreateUserInput } from '../../domain/entities/auth.types';
import type { User } from '../../domain/entities/user.entity';
import type { IUserRepository } from '../../domain/ports/user-repository.port';
import { UserMapper } from '../mappers/user.mapper';

@Injectable()
export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly database: DatabaseService) {}

  async findById(id: string): Promise<User | null> {
    const [row] = await this.database.db.select().from(users).where(eq(users.id, id)).limit(1);
    return row ? UserMapper.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const [row] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return row ? UserMapper.toDomain(row) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const [row] = await this.database.db
      .insert(users)
      .values({
        id: input.id,
        email: input.email,
        passwordHash: input.passwordHash,
      })
      .returning();

    if (!row) {
      throw new Error('No se pudo persistir el usuario en PostgreSQL.');
    }

    return UserMapper.toDomain(row);
  }
}

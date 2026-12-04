import type { UserRow } from '../../../../database/schema';
import { User } from '../../domain/entities/user.entity';

export class UserMapper {
  static toDomain(raw: UserRow): User {
    return new User(raw.id, raw.email, raw.passwordHash, raw.createdAt, raw.updatedAt);
  }
}

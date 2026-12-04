import type { UserProfileRow } from '../../../../database/schema';
import { UserProfile } from '../../domain/entities/user-profile.entity';

export class UserProfileMapper {
  static toDomain(raw: UserProfileRow): UserProfile {
    return new UserProfile(
      raw.userId,
      raw.birthDate,
      raw.biologicalSex,
      raw.heightCm,
      raw.activityLevel,
      raw.createdAt,
      raw.updatedAt,
    );
  }
}

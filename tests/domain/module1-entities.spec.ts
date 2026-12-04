import { describe, expect, it } from 'vitest';
import { RefreshToken } from '@/modules/auth/domain/entities/refresh-token.entity';
import { BodyWeightLog } from '@/modules/profile/domain/entities/body-weight-log.entity';
import { UserProfile } from '@/modules/profile/domain/entities/user-profile.entity';

describe('Module 1 domain entities', () => {
  it('RefreshToken evalúa revocación, expiración, usabilidad y propiedad', () => {
    const now = new Date('2026-12-04T15:00:00.000Z');
    const active = new RefreshToken(
      'tok-1',
      'user-1',
      'fam-1',
      'a'.repeat(64),
      null,
      new Date('2027-01-03T15:00:00.000Z'),
      null,
      now,
    );

    expect(active.isRevoked()).toBe(false);
    expect(active.isExpired(now)).toBe(false);
    expect(active.isUsable(now)).toBe(true);
    expect(active.belongsToUser('user-1')).toBe(true);
    expect(active.belongsToUser('user-2')).toBe(false);

    const revoked = new RefreshToken(
      'tok-2',
      'user-1',
      'fam-1',
      'b'.repeat(64),
      'tok-3',
      new Date('2027-01-03T15:00:00.000Z'),
      now,
      now,
    );
    expect(revoked.isRevoked()).toBe(true);
    expect(revoked.isUsable(now)).toBe(false);

    const expired = new RefreshToken(
      'tok-3',
      'user-1',
      'fam-1',
      'c'.repeat(64),
      null,
      new Date('2026-12-04T14:59:59.000Z'),
      null,
      new Date('2026-11-04T14:59:59.000Z'),
    );
    expect(expired.isExpired(now)).toBe(true);
    expect(expired.isUsable(now)).toBe(false);
  });

  it('UserProfile y BodyWeightLog validan edad mínima y pertenencia', () => {
    const ref = new Date('2026-12-04T15:00:00.000Z');
    const adultProfile = new UserProfile(
      'user-1',
      '1995-06-15',
      'MASCULINO',
      178,
      'MODERADO',
      ref,
      ref,
    );
    const underageProfile = new UserProfile(
      'user-2',
      '2015-01-01',
      'FEMENINO',
      145,
      'ACTIVO',
      ref,
      ref,
    );

    expect(adultProfile.getAgeYears(ref)).toBe(31);
    expect(adultProfile.meetsMinimumAge(ref)).toBe(true);
    expect(underageProfile.meetsMinimumAge(ref)).toBe(false);

    const log = new BodyWeightLog('log-1', 'user-1', 78.5, ref, ref);
    expect(log.belongsToUser('user-1')).toBe(true);
    expect(log.belongsToUser('user-2')).toBe(false);
  });
});

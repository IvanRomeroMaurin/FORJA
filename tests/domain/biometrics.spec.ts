import { describe, expect, it } from 'vitest';
import {
  CompleteOnboardingRequestSchema,
  RegisterRequestSchema,
  UpdatePreferencesRequestSchema,
  UpdateProfileRequestSchema,
  calculateAgeYears,
  isValidCalendarDate,
} from '@forja/domain';

describe('biometrics utils & Module 1 Zod contracts', () => {
  it('valida fechas calendario reales y rechaza fechas inexistentes', () => {
    expect(isValidCalendarDate('1996-02-29')).toBe(true);
    expect(isValidCalendarDate('1995-02-29')).toBe(false);
    expect(isValidCalendarDate('2024-02-30')).toBe(false);
    expect(isValidCalendarDate('1899-12-31')).toBe(false);
    expect(isValidCalendarDate('15-06-1995')).toBe(false);
  });

  it('calcula edad cumplida considerando si ya pasó el cumpleaños en el año', () => {
    const ref = new Date(Date.UTC(2026, 5, 15)); // 2026-06-15
    expect(calculateAgeYears('2000-06-15', ref)).toBe(26);
    expect(calculateAgeYears('2000-06-16', ref)).toBe(25);
    expect(calculateAgeYears('2013-06-15', ref)).toBe(13);
    expect(calculateAgeYears('2013-06-16', ref)).toBe(12);
  });

  it('rechaza fecha de nacimiento futura o inválida', () => {
    const ref = new Date(Date.UTC(2026, 5, 15));
    expect(() => calculateAgeYears('2026-06-16', ref)).toThrow(RangeError);
    expect(() => calculateAgeYears('2024-02-30', ref)).toThrow(RangeError);
  });

  it('normaliza email y exige rango de contraseña 8-128 en RegisterRequestSchema', () => {
    const parsed = RegisterRequestSchema.parse({
      email: '  Ivan@Forja.App  ',
      password: 'Password123!',
    });
    expect(parsed.email).toBe('ivan@forja.app');

    expect(RegisterRequestSchema.safeParse({ email: 'a@b.com', password: 'short' }).success).toBe(
      false,
    );
    expect(
      RegisterRequestSchema.safeParse({ email: 'a@b.com', password: 'x'.repeat(129) }).success,
    ).toBe(false);
  });

  it('valida cotas biométricas y exige al menos un campo en updates parciales', () => {
    expect(
      CompleteOnboardingRequestSchema.safeParse({
        birthDate: '1995-06-15',
        biologicalSex: 'MASCULINO',
        heightCm: 178,
        weightKg: 78.5,
        activityLevel: 'MODERADO',
      }).success,
    ).toBe(true);

    expect(
      CompleteOnboardingRequestSchema.safeParse({
        birthDate: '1995-06-15',
        biologicalSex: 'MASCULINO',
        heightCm: 99,
        weightKg: 78.5,
        activityLevel: 'MODERADO',
      }).success,
    ).toBe(false);

    expect(UpdateProfileRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdatePreferencesRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdatePreferencesRequestSchema.safeParse({ dailyStepGoal: 12000 }).success).toBe(true);
    expect(UpdatePreferencesRequestSchema.safeParse({ weeklyWorkoutDaysGoal: 8 }).success).toBe(
      false,
    );
  });
});

import { describe, expect, it } from 'vitest';
import {
  calculateBmrKcal,
  calculateCardioCaloriesKcal,
  calculateCardioPaceMinPerKm,
  calculateCardioSpeedKmh,
  calculateDailyExpenditureKcal,
  calculateStrengthCaloriesKcal,
  estimateCaloriesKcalFromSteps,
  estimateDistanceKmFromSteps,
  resolveStrengthMet,
} from '@forja/domain';

describe('metabolic calculations', () => {
  it('calcula TMB (Mifflin-St Jeor) y TDEE según sexo biológico y actividad', () => {
    const maleBmr = calculateBmrKcal({
      weightKg: 80,
      heightCm: 180,
      ageYears: 30,
      biologicalSex: 'MASCULINO',
    });
    expect(maleBmr).toBe(1780);

    const femaleBmr = calculateBmrKcal({
      weightKg: 60,
      heightCm: 165,
      ageYears: 28,
      biologicalSex: 'FEMENINO',
    });
    expect(femaleBmr).toBe(1330);

    expect(
      calculateDailyExpenditureKcal({
        weightKg: 80,
        heightCm: 180,
        ageYears: 30,
        biologicalSex: 'MASCULINO',
        activityLevel: 'MODERADO',
      }),
    ).toBe(2759);
  });

  it('aplica los METs de musculación según RPE (Compendium of Physical Activities)', () => {
    expect(resolveStrengthMet(3)).toBe(3.5);
    expect(resolveStrengthMet(6)).toBe(5.0);
    expect(resolveStrengthMet(undefined)).toBe(5.0);
    expect(resolveStrengthMet(null)).toBe(5.0);
    expect(resolveStrengthMet(9)).toBe(6.0);

    expect(calculateStrengthCaloriesKcal({ weightKg: 80, durationMinutes: 60, rpe: 4 })).toBe(280);
    expect(calculateStrengthCaloriesKcal({ weightKg: 80, durationMinutes: 60 })).toBe(400);
    expect(calculateStrengthCaloriesKcal({ weightKg: 80, durationMinutes: 60, rpe: 9 })).toBe(480);
  });

  it('calcula calorías, velocidad y ritmo en cardio', () => {
    expect(
      calculateCardioCaloriesKcal({
        discipline: 'TROTE',
        weightKg: 75,
        durationMinutes: 40,
        rpe: 6,
      }),
    ).toBe(400);

    expect(
      calculateCardioCaloriesKcal({
        discipline: 'SPRINT',
        weightKg: 75,
        durationMinutes: 20,
        rpe: 9,
      }),
    ).toBe(338);

    expect(calculateCardioSpeedKmh(10, 50)).toBe(12);
    expect(calculateCardioPaceMinPerKm(10, 50)).toBe(5);
    expect(calculateCardioPaceMinPerKm(0, 30)).toBeNull();
  });

  it('estima distancia y calorías a partir de pasos diarios', () => {
    const distanceKm = estimateDistanceKmFromSteps({
      steps: 8000,
      heightCm: 180,
      biologicalSex: 'MASCULINO',
    });
    expect(distanceKm).toBe(5.98);

    const kcal = estimateCaloriesKcalFromSteps({
      steps: 8000,
      weightKg: 80,
      heightCm: 180,
      biologicalSex: 'MASCULINO',
    });
    expect(kcal).toBe(273);
  });

  it('rechaza entradas fuera de rango', () => {
    expect(() => resolveStrengthMet(0)).toThrow(RangeError);
    expect(() => resolveStrengthMet(11)).toThrow(RangeError);
    expect(() => resolveStrengthMet(5.5)).toThrow(RangeError);
    expect(() => calculateStrengthCaloriesKcal({ weightKg: -5, durationMinutes: 30 })).toThrow(
      RangeError,
    );
    expect(() => calculateCardioSpeedKmh(5, 0)).toThrow(RangeError);
    expect(() =>
      estimateDistanceKmFromSteps({ steps: -10, heightCm: 175, biologicalSex: 'FEMENINO' }),
    ).toThrow(RangeError);
  });
});

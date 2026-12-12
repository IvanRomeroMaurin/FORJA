import { describe, expect, it } from 'vitest';
import {
  endOfMonthDateKey,
  groupDailyPointsByWeek,
  shiftMonthDateKey,
  startOfMonthDateKey,
  summarizePeriodReport,
} from '@forja/domain';

describe('reports calculations', () => {
  it('computes month boundaries including leap years and month shifting', () => {
    expect(startOfMonthDateKey('2026-12-05')).toBe('2026-12-01');
    expect(endOfMonthDateKey('2026-12-05')).toBe('2026-12-31');
    expect(endOfMonthDateKey('2024-02-10')).toBe('2024-02-29');
    expect(endOfMonthDateKey('2026-02-10')).toBe('2026-02-28');
    expect(shiftMonthDateKey('2026-01-15', -1)).toBe('2025-12-01');
    expect(shiftMonthDateKey('2026-12-01', 1)).toBe('2027-01-01');
  });

  it('aggregates daily calories from gym, cardio and steps accurately', () => {
    const report = summarizePeriodReport(
      '2026-12-05',
      '2026-12-05',
      {
        workouts: [
          { dateKey: '2026-12-05', durationMinutes: 50, volumeKg: 6200, caloriesKcal: 310 },
          { dateKey: '2026-12-04', durationMinutes: 40, volumeKg: 4000, caloriesKcal: 250 },
        ],
        cardio: [
          {
            dateKey: '2026-12-05',
            discipline: 'CAMINATA',
            durationSeconds: 1800,
            distanceKm: 2.5,
            caloriesKcal: 140,
          },
        ],
        stepLogs: [{ date: '2026-12-05', steps: 7500, distanceKm: 5.4, caloriesKcal: 280 }],
      },
      '2026-12-05',
    );

    expect(report.totalDays).toBe(1);
    expect(report.totalCaloriesKcal).toBe(730);
    expect(report.workoutCaloriesKcal).toBe(310);
    expect(report.cardioCaloriesKcal).toBe(140);
    expect(report.stepCaloriesKcal).toBe(280);
    expect(report.activeMinutes).toBe(80);
    expect(report.volumeKg).toBe(6200);
    expect(report.cardioDistanceKm).toBe(2.5);
    expect(report.steps).toBe(7500);
    expect(report.activeDays).toBe(1);
    expect(report.dailyPoints).toHaveLength(1);
  });

  it('computes elapsed-day average for in-progress weeks and groups monthly weeks cleanly', () => {
    const report = summarizePeriodReport(
      '2026-12-01',
      '2026-12-31',
      {
        workouts: [
          { dateKey: '2026-12-02', durationMinutes: 60, volumeKg: 5000, caloriesKcal: 400 },
        ],
        cardio: [
          {
            dateKey: '2026-12-05',
            discipline: 'TROTE',
            durationSeconds: 1500,
            distanceKm: 4.5,
            caloriesKcal: 350,
          },
        ],
        stepLogs: [
          { date: '2026-12-01', steps: 6000, distanceKm: 4.2, caloriesKcal: 250 },
          { date: '2026-12-05', steps: 8000, distanceKm: 5.8, caloriesKcal: 300 },
        ],
      },
      '2026-12-05',
    );

    expect(report.totalDays).toBe(31);
    expect(report.elapsedDays).toBe(5);
    expect(report.totalCaloriesKcal).toBe(1300);
    expect(report.avgDailyCaloriesKcal).toBe(260);

    const weeks = groupDailyPointsByWeek(report.dailyPoints);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]?.totalCaloriesKcal).toBe(1300);
    expect(weeks[0]?.label).toBe('S1');
  });

  it('adds daily basal expenditure (BMR) to exercise calories and excludes future days', () => {
    const report = summarizePeriodReport(
      '2026-12-07',
      '2026-12-13',
      {
        workouts: [
          { dateKey: '2026-12-07', durationMinutes: 60, volumeKg: 6000, caloriesKcal: 400 },
        ],
        cardio: [
          {
            dateKey: '2026-12-08',
            discipline: 'TROTE',
            durationSeconds: 1800,
            distanceKm: 5,
            caloriesKcal: 320,
          },
        ],
        stepLogs: [
          { date: '2026-12-07', steps: 8000, distanceKm: 5.8, caloriesKcal: 260 },
          { date: '2026-12-09', steps: 5000, distanceKm: 3.6, caloriesKcal: 160 },
        ],
        basalDailyKcal: 1750,
      },
      '2026-12-09',
    );

    // 3 días transcurridos (07, 08, 09); 4 días futuros (10..13) sin basal.
    expect(report.elapsedDays).toBe(3);
    expect(report.basalDailyKcal).toBe(1750);
    expect(report.totalBasalCaloriesKcal).toBe(5250);
    expect(report.totalCaloriesKcal).toBe(1140);
    expect(report.totalExpenditureKcal).toBe(6390);
    expect(report.avgDailyExpenditureKcal).toBe(2130);

    // Día 07: 1750 basal + 400 gym + 260 pasos = 2410 kcal
    expect(report.dailyPoints[0]?.basalCaloriesKcal).toBe(1750);
    expect(report.dailyPoints[0]?.totalExpenditureKcal).toBe(2410);
    // Día 10 (futuro): 0 basal y 0 gasto total
    expect(report.dailyPoints[3]?.basalCaloriesKcal).toBe(0);
    expect(report.dailyPoints[3]?.totalExpenditureKcal).toBe(0);

    const weeks = groupDailyPointsByWeek(report.dailyPoints);
    expect(weeks[0]?.basalCaloriesKcal).toBe(5250);
    expect(weeks[0]?.totalExpenditureKcal).toBe(6390);
  });
});

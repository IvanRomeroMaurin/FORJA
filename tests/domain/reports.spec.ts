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
});

import type { CardioDiscipline } from '@forja/domain';

export interface HistoryWorkout {
  id: string;
  title: string;
  dateKey: string;
  durationMinutes: number;
  volumeKg: number;
  caloriesKcal: number;
  syncStatus: 'SYNCED' | 'PENDING';
}

export interface HistoryCardio {
  id: string;
  discipline: CardioDiscipline;
  dateKey: string;
  durationSeconds: number;
  distanceKm: number | null;
  caloriesKcal: number;
  syncStatus: 'SYNCED' | 'PENDING';
}

export interface HistoryStepLog {
  date: string;
  steps: number;
  distanceKm: number;
  caloriesKcal: number;
}

export interface ActivitySnapshot {
  workouts: HistoryWorkout[];
  cardio: HistoryCardio[];
  stepLogs: HistoryStepLog[];
}

export interface ExerciseWithRecords {
  exerciseId: string;
  name: string;
  bestWeightKg: number;
  bestEstimated1Rm: number;
}

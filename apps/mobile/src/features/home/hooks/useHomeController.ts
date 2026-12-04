import { CARDIO_DISCIPLINES, estimateOneRepMax } from '@forja/domain';

export interface HomeSummaryState {
  cardioDisciplinesCount: number;
  sampleOneRepMaxKg: number;
}

export function useHomeController(): HomeSummaryState {
  return {
    cardioDisciplinesCount: CARDIO_DISCIPLINES.length,
    sampleOneRepMaxKg: estimateOneRepMax(100, 5),
  };
}

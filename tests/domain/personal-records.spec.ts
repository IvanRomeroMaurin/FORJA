import { describe, expect, it } from 'vitest';
import {
  type PrCandidateSet,
  computeExercisePersonalRecords,
  detectNewPersonalRecords,
  isEligibleForPersonalRecord,
} from '@forja/domain';

describe('personal records calculations', () => {
  it('excluye siempre series de CALENTAMIENTO, incompletas o sin peso', () => {
    expect(
      isEligibleForPersonalRecord({
        id: 's1',
        weightKg: 120,
        reps: 5,
        setType: 'CALENTAMIENTO',
        completed: true,
      }),
    ).toBe(false);

    expect(
      isEligibleForPersonalRecord({
        id: 's2',
        weightKg: 100,
        reps: 5,
        setType: 'EFECTIVA',
        completed: false,
      }),
    ).toBe(false);

    expect(
      isEligibleForPersonalRecord({
        id: 's3',
        weightKg: 0,
        reps: 15,
        setType: 'EFECTIVA',
        completed: true,
      }),
    ).toBe(false);
  });

  it('distingue de forma independiente MAX_WEIGHT y MAX_ESTIMATED_1RM', () => {
    const sets: PrCandidateSet[] = [
      { id: 'warmup', weightKg: 200, reps: 1, setType: 'CALENTAMIENTO', completed: true },
      // 110 kg x 1 => MAX_WEIGHT = 110, 1RM = 110
      { id: 'heavy', weightKg: 110, reps: 1, setType: 'EFECTIVA', completed: true },
      // 100 kg x 8 => MAX_WEIGHT = 100, 1RM = 126.67
      { id: 'volume', weightKg: 100, reps: 8, setType: 'FALLO', completed: true },
    ];

    const records = computeExercisePersonalRecords(sets);
    expect(records.maxWeight).toEqual({ value: 110, setId: 'heavy' });
    expect(records.maxEstimated1Rm).toEqual({ value: 126.67, setId: 'volume' });
  });

  it('detecta solo los PRs estrictamente superados respecto al historial previo', () => {
    const previous = computeExercisePersonalRecords([
      { id: 'old-1', weightKg: 100, reps: 5, setType: 'EFECTIVA', completed: true }, // 1RM 116.67
    ]);

    // Igualar 100 kg x 5 no dispara PR; 95 kg x 10 (1RM 126.67) solo dispara MAX_ESTIMATED_1RM
    const detected = detectNewPersonalRecords(previous, [
      { id: 'new-1', weightKg: 100, reps: 5, setType: 'EFECTIVA', completed: true },
      { id: 'new-2', weightKg: 95, reps: 10, setType: 'DROPSET', completed: true },
    ]);

    expect(detected).toEqual([
      {
        type: 'MAX_ESTIMATED_1RM',
        value: 126.67,
        previousValue: 116.67,
        setId: 'new-2',
      },
    ]);
  });

  it('permite recalcular PRs correctamente cuando se borra la sesión con el récord anterior', () => {
    const remainingSets: PrCandidateSet[] = [
      { id: 'prev', weightKg: 90, reps: 6, setType: 'EFECTIVA', completed: true },
    ];
    const recalculated = computeExercisePersonalRecords(remainingSets);

    expect(recalculated.maxWeight).toEqual({ value: 90, setId: 'prev' });
    expect(recalculated.maxEstimated1Rm).toEqual({ value: 108, setId: 'prev' });
  });
});

import { describe, expect, it } from 'vitest';
import { calculateEffectiveSetVolume, estimateOneRepMax } from '@forja/domain';

describe('strength calculations', () => {
  it('calcula 1RM exacto para 1 repetición y Epley para múltiples repeticiones', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(100, 10)).toBe(133.33);
  });

  it('rechaza pesos negativos o repeticiones menores a 1 en 1RM', () => {
    expect(() => estimateOneRepMax(-10, 5)).toThrow(RangeError);
    expect(() => estimateOneRepMax(60, 0)).toThrow(RangeError);
    expect(() => estimateOneRepMax(60, 5.5)).toThrow(RangeError);
  });

  it('excluye las series de calentamiento del volumen efectivo', () => {
    expect(calculateEffectiveSetVolume({ weightKg: 40, reps: 12, setType: 'CALENTAMIENTO' })).toBe(
      0,
    );
    expect(calculateEffectiveSetVolume({ weightKg: 80, reps: 8, setType: 'EFECTIVA' })).toBe(640);
  });
});

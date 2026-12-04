import { describe, expect, it } from 'vitest';
import { kgToLb, kmToMi, lbToKg, miToKm } from '@forja/domain';

describe('units conversions', () => {
  it('convierte kg a lb y viceversa con precisión consistente', () => {
    expect(kgToLb(100)).toBe(220.46);
    expect(lbToKg(220.46)).toBe(100);
  });

  it('convierte km a millas y viceversa', () => {
    expect(kmToMi(10)).toBe(6.21);
    expect(miToKm(6.21)).toBe(9.99);
  });

  it('rechaza valores negativos', () => {
    expect(() => kgToLb(-1)).toThrow(RangeError);
    expect(() => lbToKg(-1)).toThrow(RangeError);
    expect(() => kmToMi(-0.5)).toThrow(RangeError);
    expect(() => miToKm(-0.5)).toThrow(RangeError);
  });
});

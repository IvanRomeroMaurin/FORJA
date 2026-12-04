import { describe, expect, it } from 'vitest';
import { generateUuidV7 } from '@forja/domain';

const UUID_V7_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generateUuidV7', () => {
  it('genera un UUID versión 7 válido según RFC 9562', () => {
    const id = generateUuidV7();
    expect(id).toMatch(UUID_V7_PATTERN);
  });

  it('codifica exactamente el timestamp de 48 bits y los bits de versión/variante', () => {
    // 2026-12-04T15:00:00.000Z → 1796396400000 ms → 0x019ae8f95d80
    const timestampMs = Date.UTC(2026, 11, 4, 15, 0, 0);
    const fixedRandom = new Uint8Array([
      0xab, 0xcd, 0xff, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
    ]);

    const id = generateUuidV7({ nowMs: timestampMs, randomBytes: () => fixedRandom });

    expect(id).toMatch(UUID_V7_PATTERN);
    const expectedHexTs = timestampMs.toString(16).padStart(12, '0');
    expect(id.replace(/-/g, '').slice(0, 12)).toBe(expectedHexTs);
    // rand_a = 0xbcd → byte6 = 0x7b, byte7 = 0xcd; byte8 = (0xff & 0x3f) | 0x80 = 0xbf
    expect(id.slice(14, 18)).toBe('7bcd');
    expect(id.slice(19, 23)).toBe('bf11');
    expect(id.slice(24)).toBe('223344556677');
  });

  it('mantiene orden lexicográfico estrictamente creciente incluso en ráfaga', () => {
    const generated = Array.from({ length: 200 }, () => generateUuidV7());

    for (let i = 1; i < generated.length; i++) {
      expect(generated[i]! > generated[i - 1]!).toBe(true);
    }
    expect(new Set(generated).size).toBe(generated.length);
  });

  it('rechaza timestamps inválidos o proveedores de entropía insuficientes', () => {
    expect(() => generateUuidV7({ nowMs: -1 })).toThrow(RangeError);
    expect(() => generateUuidV7({ nowMs: 12.5 })).toThrow(RangeError);
    expect(() => generateUuidV7({ nowMs: 0x1000000000000 })).toThrow(RangeError);
    expect(() => generateUuidV7({ nowMs: 1000, randomBytes: () => new Uint8Array(9) })).toThrow(
      RangeError,
    );
  });
});

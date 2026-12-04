import { describe, expect, it } from 'vitest';
import { buildMonthCells } from '@mobile/features/progress/hooks/calendar-cells';

describe('buildMonthCells', () => {
  it('pads the first week so the 1st falls on the right weekday (Monday-first)', () => {
    // 1 dic 2026 es martes → una celda vacía al inicio
    const cells = buildMonthCells(2026, 11);
    expect(cells[0]).toBeNull();
    expect(cells[1]).toBe('2026-12-01');
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(cells.at(-1)).toBeNull();
    expect(cells.length % 7).toBe(0);
  });

  it('starts at column 0 when the month begins on Monday', () => {
    // 1 jun 2026 es lunes
    expect(buildMonthCells(2026, 5)[0]).toBe('2026-06-01');
  });

  it('handles leap-year February and Sunday starts', () => {
    // 1 feb 2026 es domingo → 6 vacías
    const cells = buildMonthCells(2026, 1);
    expect(cells.slice(0, 6).every((c) => c === null)).toBe(true);
    expect(cells[6]).toBe('2026-02-01');
    expect(cells.filter(Boolean)).toHaveLength(28);
    expect(buildMonthCells(2028, 1).filter(Boolean)).toHaveLength(29);
  });
});

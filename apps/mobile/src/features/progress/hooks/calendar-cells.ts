/** Celdas del mes en filas de 7 (lunes a domingo); `null` rellena los días fuera del mes. */
export function buildMonthCells(year: number, monthIndex: number): Array<string | null> {
  const first = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
  const lead = (new Date(`${first}T00:00:00.000Z`).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<string | null> = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(
      `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    );
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

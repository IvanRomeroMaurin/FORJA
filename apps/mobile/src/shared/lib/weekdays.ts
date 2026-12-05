export const WEEKDAY_OPTIONS = [
  { value: 1, short: 'L', abbr: 'Lun', label: 'Lunes' },
  { value: 2, short: 'M', abbr: 'Mar', label: 'Martes' },
  { value: 3, short: 'X', abbr: 'Mié', label: 'Miércoles' },
  { value: 4, short: 'J', abbr: 'Jue', label: 'Jueves' },
  { value: 5, short: 'V', abbr: 'Vie', label: 'Viernes' },
  { value: 6, short: 'S', abbr: 'Sáb', label: 'Sábado' },
  { value: 7, short: 'D', abbr: 'Dom', label: 'Domingo' },
] as const;

export function getWeekdayLabel(weekday: number | null | undefined): string | null {
  return WEEKDAY_OPTIONS.find((item) => item.value === weekday)?.label ?? null;
}

export function getWeekdayAbbr(weekday: number | null | undefined): string | null {
  return WEEKDAY_OPTIONS.find((item) => item.value === weekday)?.abbr ?? null;
}

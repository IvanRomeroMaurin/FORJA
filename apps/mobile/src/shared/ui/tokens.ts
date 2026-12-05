/**
 * Tokens visuales de Forja Mobile: dos paletas (oscura y clara) con el mismo acento naranja.
 * Cada tipo de actividad tiene su propio color: fuerza = acento, cardio = azul, pasos = amarillo.
 */
export type ThemeScheme = 'light' | 'dark';

const DARK = {
  bg: '#121212',
  surface: '#1E1E1E',
  surfacePressed: '#2A2A2A',
  border: '#2C2C2C',
  borderStrong: '#3D3D3D',
  ink: '#F2F2F2',
  inkMuted: '#9A9A9A',
  inkSubtle: '#6B6B6B',
  accent: '#FF6B2C',
  accentPressed: '#E5551A',
  accentInk: '#1A0A02',
  cardio: '#3DA9FC',
  steps: '#F2C94C',
  danger: '#EF4444',
  dangerBorder: '#7F1D1D',
  warn: '#F59E0B',
};

const LIGHT: typeof DARK = {
  bg: '#F3F3F2',
  surface: '#FFFFFF',
  surfacePressed: '#EAEAE8',
  border: '#E4E4E2',
  borderStrong: '#CFCFCC',
  ink: '#161616',
  inkMuted: '#5F5F5C',
  inkSubtle: '#8E8E8A',
  accent: '#F4571D',
  accentPressed: '#D94812',
  accentInk: '#FFFFFF',
  cardio: '#1C86E0',
  steps: '#C99700',
  danger: '#DC2626',
  dangerBorder: '#FCA5A5',
  warn: '#D97706',
};

export const PALETTES: Record<ThemeScheme, typeof DARK> = { dark: DARK, light: LIGHT };

/**
 * Objeto mutable a propósito: cientos de usos en `color={UI_COLORS.x}` leen el valor al renderizar.
 * `applyTheme` lo reescribe antes de montar el árbol (que se remonta por `key={scheme}`), así no hace
 * falta pasar un hook por cada ícono. No lo leas a nivel de módulo: ahí queda congelado en oscuro.
 */
export const UI_COLORS: typeof DARK = { ...DARK };

export function applyTheme(scheme: ThemeScheme): void {
  Object.assign(UI_COLORS, PALETTES[scheme]);
}

function hexToTriplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** Variables CSS que consumen las clases de Tailwind (`bg-canvas`, `text-ink`, …). */
export function themeVars(scheme: ThemeScheme): Record<string, string> {
  const p = PALETTES[scheme];
  return {
    '--c-canvas': hexToTriplet(p.bg),
    '--c-surface': hexToTriplet(p.surface),
    '--c-surface-pressed': hexToTriplet(p.surfacePressed),
    '--c-line': hexToTriplet(p.border),
    '--c-line-strong': hexToTriplet(p.borderStrong),
    '--c-ink': hexToTriplet(p.ink),
    '--c-ink-muted': hexToTriplet(p.inkMuted),
    '--c-ink-subtle': hexToTriplet(p.inkSubtle),
    '--c-accent': hexToTriplet(p.accent),
    '--c-accent-ink': hexToTriplet(p.accentInk),
    '--c-cardio': hexToTriplet(p.cardio),
    '--c-steps': hexToTriplet(p.steps),
  };
}

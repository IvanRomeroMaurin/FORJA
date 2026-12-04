/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#121212',
        surface: '#1E1E1E',
        'surface-pressed': '#2A2A2A',
        line: '#2C2C2C',
        'line-strong': '#3D3D3D',
        ink: '#F2F2F2',
        'ink-muted': '#9A9A9A',
        'ink-subtle': '#6B6B6B',
        accent: '#FF6B2C',
        'accent-ink': '#1A0A02',
        cardio: '#3DA9FC',
        steps: '#F2C94C',
      },
    },
  },
  plugins: [],
};

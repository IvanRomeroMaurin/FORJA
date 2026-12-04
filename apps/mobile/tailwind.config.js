/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#0F0F10',
        surface: '#171719',
        'surface-pressed': '#202024',
        line: '#262629',
        'line-strong': '#3A3A3F',
        ink: '#F5F5F7',
        'ink-muted': '#9898A0',
        'ink-subtle': '#63636B',
        accent: '#10B981',
        'accent-ink': '#051B11',
      },
    },
  },
  plugins: [],
};

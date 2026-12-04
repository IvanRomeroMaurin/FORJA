import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const pkg = (p: string) => resolve(__dirname, p);

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.{test,spec}.ts'],
    exclude: ['**/node_modules/**', '**/*.integracion.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['apps/*/src/**/*.ts', 'packages/*/src/**/*.ts'],
    },
  },
  resolve: {
    alias: {
      '@forja/domain': pkg('packages/domain/src'),
      '@mobile': pkg('apps/mobile/src'),
      '@': pkg('apps/api/src'),
    },
  },
});

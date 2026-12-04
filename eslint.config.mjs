import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.turbo/**',
      '**/.expo/**',
      '**/coverage/**',
      '**/drizzle/**',
      '**/babel.config.js',
      '**/metro.config.js',
      '**/tailwind.config.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2022,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  // Frontera de monorepo: las apps nunca se importan entre sí ni usan SDK de Supabase
  {
    files: ['apps/api/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@forja/mobile', '@forja/mobile/*', '**/apps/mobile/**'],
              message:
                'Las apps no pueden importarse entre sí. Compartí contratos o lógica mediante @forja/domain.',
            },
            {
              group: ['@supabase/*'],
              message:
                'Prohibido importar SDKs de Supabase. Conectamos a PostgreSQL puro vía DATABASE_URL.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/mobile/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@forja/api', '@forja/api/*', '**/apps/api/**'],
              message:
                'Las apps no pueden importarse entre sí. Compartí contratos o lógica mediante @forja/domain.',
            },
            {
              group: ['@supabase/*'],
              message:
                'Prohibido importar SDKs de Supabase. Conectamos a la API propia o a Expo SQLite.',
            },
          ],
        },
      ],
    },
  },
  // Frontera de dominio compartido: @forja/domain es TypeScript puro sin frameworks
  {
    files: ['packages/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@nestjs/*',
                'react',
                'react-native',
                'expo',
                'expo-*',
                'drizzle-orm',
                'drizzle-orm/*',
                '@supabase/*',
                '@forja/api',
                '@forja/mobile',
              ],
              message:
                '@forja/domain debe permanecer libre de frameworks, ORM y dependencias nativas.',
            },
          ],
        },
      ],
    },
  },
  // Fronteras del Monolito Modular en apps/api (Clean Architecture POR MÓDULO)
  {
    files: ['apps/api/src/**/*.ts'],
    plugins: {
      boundaries,
    },
    settings: {
      'import/resolver': {
        typescript: {
          project: './apps/api/tsconfig.json',
        },
      },
      'boundaries/elements': [
        {
          type: 'domain',
          pattern: 'apps/api/src/modules/*/domain/**',
          capture: ['module'],
        },
        {
          type: 'application',
          pattern: 'apps/api/src/modules/*/application/**',
          capture: ['module'],
        },
        {
          type: 'infrastructure',
          pattern: 'apps/api/src/modules/*/infrastructure/**',
          capture: ['module'],
        },
        {
          type: 'presentation',
          pattern: 'apps/api/src/modules/*/presentation/**',
          capture: ['module'],
        },
        {
          type: 'common',
          pattern: 'apps/api/src/common/**',
        },
        {
          type: 'database',
          pattern: 'apps/api/src/database/**',
        },
      ],
    },
    rules: {
      // NestJS usa `emitDecoratorMetadata` en runtime para resolver clases inyectadas
      // por constructor; convertirlos a `import type` rompe la DI en ejecución.
      '@typescript-eslint/consistent-type-imports': 'off',
      'boundaries/element-types': [
        'error',
        {
          default: 'allow',
          rules: [
            {
              from: 'domain',
              disallow: ['application', 'infrastructure', 'presentation', 'database'],
              message:
                'Regla de arquitectura: domain es puro y no puede depender de application, infrastructure, presentation ni database.',
            },
            {
              from: 'application',
              disallow: ['infrastructure', 'presentation', 'database'],
              message:
                'Regla de arquitectura: application solo orquesta domain y common/contracts, nunca infrastructure, presentation ni database.',
            },
            {
              from: ['domain', 'application'],
              disallow: [
                ['domain', { module: '!${module}' }],
                ['application', { module: '!${module}' }],
              ],
              message:
                'Regla de monolito modular: un módulo no puede importar internals de otro módulo. Usá un contrato en common/contracts/.',
            },
          ],
        },
      ],
    },
  },
  // Pureza tecnológica en domain y application de cada módulo de apps/api
  {
    files: ['apps/api/src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', 'drizzle-orm', 'drizzle-orm/*', 'pg', '@supabase/*'],
              message: 'La capa domain de un módulo no puede depender de NestJS, Drizzle ni pg.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['drizzle-orm', 'drizzle-orm/*', 'pg', '@nestjs/event-emitter', '@supabase/*'],
              message:
                'La capa application no puede importar Drizzle, pg ni EventEmitter2 directamente; declaralo como puerto en domain/ports/.',
            },
          ],
        },
      ],
    },
  },
  // Fronteras de apps/mobile: dirección única app → features → shared + aislamiento entre features
  {
    files: ['apps/mobile/src/**/*.{ts,tsx}'],
    plugins: {
      boundaries,
    },
    settings: {
      'import/resolver': {
        typescript: {
          project: './apps/mobile/tsconfig.json',
        },
      },
      'boundaries/elements': [
        {
          type: 'mobile-app',
          pattern: 'apps/mobile/src/app/**',
        },
        {
          type: 'mobile-feature-public',
          pattern: 'apps/mobile/src/features/*/index.ts',
          mode: 'full',
          capture: ['feature'],
        },
        {
          type: 'mobile-feature-components',
          pattern: 'apps/mobile/src/features/*/components/**',
          capture: ['feature'],
        },
        {
          type: 'mobile-feature-hooks',
          pattern: 'apps/mobile/src/features/*/hooks/**',
          capture: ['feature'],
        },
        {
          type: 'mobile-feature-store',
          pattern: 'apps/mobile/src/features/*/store/**',
          capture: ['feature'],
        },
        {
          type: 'mobile-feature-data',
          pattern: 'apps/mobile/src/features/*/data/**',
          capture: ['feature'],
        },
        {
          type: 'mobile-shared-db',
          pattern: 'apps/mobile/src/shared/db/**',
        },
        {
          type: 'mobile-shared-api',
          pattern: 'apps/mobile/src/shared/api/**',
        },
        {
          type: 'mobile-shared-storage',
          pattern: 'apps/mobile/src/shared/storage/**',
        },
        {
          type: 'mobile-shared',
          pattern: 'apps/mobile/src/shared/**',
        },
      ],
    },
    rules: {
      'boundaries/element-types': [
        'error',
        {
          default: 'allow',
          rules: [
            {
              from: [
                'mobile-shared',
                'mobile-shared-db',
                'mobile-shared-api',
                'mobile-shared-storage',
              ],
              disallow: [
                'mobile-app',
                'mobile-feature-public',
                'mobile-feature-components',
                'mobile-feature-hooks',
                'mobile-feature-store',
                'mobile-feature-data',
              ],
              message:
                'Regla de arquitectura mobile: shared/ no puede importar nada de features/ ni de app/.',
            },
            {
              from: [
                'mobile-feature-public',
                'mobile-feature-components',
                'mobile-feature-hooks',
                'mobile-feature-store',
                'mobile-feature-data',
              ],
              disallow: ['mobile-app'],
              message: 'Regla de arquitectura mobile: features/ no puede importar nada de app/.',
            },
            {
              from: ['mobile-app'],
              disallow: [
                'mobile-feature-components',
                'mobile-feature-hooks',
                'mobile-feature-store',
                'mobile-feature-data',
                'mobile-shared-db',
              ],
              message:
                'Regla de arquitectura mobile: app/ (Thin Shell) solo importa features por su index.ts (@/features/<nombre>) y nunca toca shared/db/.',
            },
            {
              from: [
                'mobile-feature-public',
                'mobile-feature-components',
                'mobile-feature-hooks',
                'mobile-feature-store',
                'mobile-feature-data',
              ],
              disallow: [
                ['mobile-feature-components', { feature: '!${feature}' }],
                ['mobile-feature-hooks', { feature: '!${feature}' }],
                ['mobile-feature-store', { feature: '!${feature}' }],
                ['mobile-feature-data', { feature: '!${feature}' }],
              ],
              message:
                'Regla de arquitectura mobile: un feature solo puede importar otro feature a través de su index.ts (@/features/<otro>).',
            },
            {
              from: ['mobile-feature-components'],
              disallow: [
                'mobile-feature-data',
                'mobile-shared-db',
                'mobile-shared-api',
                'mobile-shared-storage',
              ],
              message:
                'Regla de arquitectura mobile: components/ no accede directo a data/, shared/db/, shared/api/ ni shared/storage/. Pasá siempre por un hook controller (hooks/useXController).',
            },
          ],
        },
      ],
    },
  },
  // Pureza en components/ de apps/mobile: cero Drizzle, SQLite o SecureStore directo
  {
    files: ['apps/mobile/src/features/*/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['drizzle-orm', 'drizzle-orm/*', 'expo-sqlite', 'expo-secure-store'],
              message:
                'Los componentes de UI no pueden importar Drizzle, Expo SQLite ni SecureStore directamente; delegá a data/ y hooks/.',
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
);

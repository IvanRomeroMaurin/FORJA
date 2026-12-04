# Forja

Aplicación móvil **offline-first** para seguimiento diario de actividad física, cardio (caminata, trote, sprint, ciclismo, natación) y entrenamiento de musculación (rutinas, modo gym en vivo, temporizador de descanso y seguimiento de PRs).

## Arquitectura en breve

Monorepo gestionado con **pnpm workspaces** y **Turborepo**:

- `packages/domain` (`@forja/domain`): TypeScript puro + Zod. Fuente única de verdad para contratos, enums, conversiones de unidades y fórmulas metabólicas/musculación.
- `apps/api` (`@forja/api`): API REST modular en **NestJS** con Clean Architecture, **Drizzle ORM** sobre PostgreSQL puro (local en Docker, Supabase en producción vía `DATABASE_URL`) y autenticación propia (JWT + Argon2).
- `apps/mobile` (`@forja/mobile`): **React Native + Expo** (Expo Router, NativeWind, Zustand, TanStack Query, Expo Secure Store) con persistencia offline en **Expo SQLite + Drizzle ORM**.

## Primeros pasos

1. Seguí la guía de entorno en [CONTRIBUTING.md](./CONTRIBUTING.md).
2. Revisá el índice de documentación en [docs/README.md](./docs/README.md).
3. Consultá el plan del MVP en [docs/alcance.md](./docs/alcance.md) y el estado actual en [docs/status.md](./docs/status.md).

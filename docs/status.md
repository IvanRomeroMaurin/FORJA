# Estado del proyecto — Forja

Última actualización: **2026-12-04**

> **Regla:** este documento refleja solo lo verificado contra el código y ejecuciones reales. Si no coincide con el repo, el código tiene la razón y este archivo se corrige.

## Resumen por área

| Área                                                     | Estado | Notas                                                                                                                                                            |
| :------------------------------------------------------- | :----: | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo, ESLint boundaries, Prettier y CI               |   ✅   | `pnpm@9.15.0` + Turborepo + `eslint-plugin-boundaries` + GitHub Actions                                                                                          |
| Documentación, ADRs (`0001`–`0012`) y Skills             |   ✅   | `AGENTS.md`, `CLAUDE.md`, `docs/*`, 12 ADRs y 9 skills en `.claude/skills/` (`skills-lock.json`)                                                                 |
| Dominio compartido (`@forja/domain`)                     |   ✅   | Enums, `kg/lb`, `km/mi`, `generateUuidV7`, biometría, 1RM, volumen efectivo, metabólicas, PRs, 64 ejercicios, 3 plantillas de rutinas y contratos M1–M3          |
| Backend API (`@forja/api`) — Monolito Modular            |   🟡   | Base + `modules/health`, `modules/auth`, `modules/profile`, `modules/exercises` y `modules/routines` (rutina activa única + plantillas clonables + contratos)    |
| Base de datos local (`docker-compose` + `scripts/db.sh`) |   ✅   | `forja-postgres` (PG 16) levantado, migraciones `0000`–`0002` (10 tablas) aplicadas, seed (64 ejercicios + 3 plantillas) y `db/schema.generated.sql` al día      |
| App Mobile (`@forja/mobile`)                             |   🟡   | `app → features → shared`, SQLite + migraciones `0000`–`0001` + `sync_queue` + `sync-engine`, refresh single-flight y `auth`, `profile`, `exercises`, `routines` |
| Módulo 1 — Auth y Perfil Biométrico                      |   🟡   | `@forja/domain` + `apps/api` (verificado E2E en PG 16) + `apps/mobile` (pantallas y refresh client testeados); pendiente smoke test interactivo en emulador      |
| Módulo 2 — Biblioteca de Ejercicios                      |   🟡   | Catálogo curado de 64 ejercicios + PG `0001`/seed + API E2E + SQLite offline + pantalla/filtros en mobile listos; pendiente verificación en emulador Android     |
| Módulo 3 — Gestión de Rutinas                            |   🟡   | 3 plantillas prearmadas + PG `0002`/seed + API E2E + SQLite `0001` offline + pantalla/clonación/activación listos; pendiente verificación en emulador Android    |
| Módulo 4 — Ejecución en Vivo (Modo Gym)                  |   ⬜   | Pendiente                                                                                                                                                        |
| Módulo 5 — Actividad Diaria y Cardio                     |   ⬜   | Pendiente                                                                                                                                                        |
| Módulo 6 — Dashboard, Historial y Progreso               |   ⬜   | Pendiente                                                                                                                                                        |

Leyenda: ✅ Completo y verificado · 🟡 En progreso / base lista · ⬜ Pendiente

---

## Detalle por área

### Configuración del Monorepo, CI y Documentación

- Repositorio Git inicializado en rama `main` con `.gitignore`, `.editorconfig`, `.nvmrc` (Node 22), `.npmrc` (`node-linker=hoisted`), `pnpm-workspace.yaml` y `turbo.json`.
- ESLint 9 flat config (`eslint.config.mjs`) con `eslint-plugin-boundaries` bloqueando imports cruzados entre apps, imports de `@supabase/*`, imports de frameworks en `@forja/domain`, violaciones de capas e imports cruzados en `apps/api/src/modules/<modulo>/` y violaciones de `app → features → shared` y `components/` en `apps/mobile/src/`.
- Workflow de CI en `.github/workflows/ci.yml` y plantilla de PR en `.github/pull_request_template.md`.
- Documentación completa: `AGENTS.md`, `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `docs/README.md`, `docs/alcance.md`, `docs/architecture.md`, `docs/domain-architecture.md`, `docs/api-architecture.md`, `docs/mobile-architecture.md`, `docs/migraciones.md`, `docs/git-workflow.md` y ADRs `0001`–`0012` en `docs/decisions/`.
- Documentos originales movidos a `docs/referencia/`.
- Skills registradas en `.claude/skills/` y `skills-lock.json` (2 propias de Forja + 7 del stack: `nestjs-modular-monolith`, `nestjs-clean-typescript`, `nestjs-best-practices`, `nestjs-patterns`, `turborepo-monorepo`, `typescript-clean-code`, `clean-code`).

**Cómo se verificó:**

- `pnpm run lint` → exit code `0` (0 errores, 0 warnings).
- `pnpm run format:check` → exit code `0`.
- `pnpm run typecheck` → exit code `0` (4/4 tareas).
- `pnpm run build` → exit code `0` (`@forja/domain`, `@forja/api`, `@forja/mobile`).

**Pendiente / no verificado:**

- Corrida real de `.github/workflows/ci.yml` en GitHub Actions (pendiente de conectar remoto y pushear primer commit).

### Dominio compartido (`packages/domain`)

- Enums y schemas Zod base en `packages/domain/src/enums/training.enums.ts`.
- Conversiones puras `kgToLb`, `lbToKg`, `kmToMi`, `miToKm` en `src/utils/units.ts`.
- Generador `generateUuidV7` (RFC 9562 con orden monotónico intra-milisegundo) en `src/utils/uuid.ts`.
- Constantes y utilidades biométricas puras (`isValidCalendarDate`, `calculateAgeYears`) en `src/utils/biometrics.ts`.
- Cálculos de fuerza `estimateOneRepMax` (Epley) y `calculateEffectiveSetVolume` (excluyendo `CALENTAMIENTO`) en `src/calculations/strength.ts`.
- Fórmulas metabólicas en `src/calculations/metabolic.ts`: TMB (Mifflin-St Jeor), TDEE, calorías de musculación por RPE (`3.5 / 5.0 / 6.0` MET), calorías/velocidad/ritmo de cardio en las 5 disciplinas y distancia/calorías por pasos.
- Detección y recálculo puro de récords personales (`MAX_WEIGHT` y `MAX_ESTIMATED_1RM`, excluyendo `CALENTAMIENTO`) en `src/calculations/personal-records.ts`.
- Catálogo inicial curado de 64 ejercicios clásicos con UUIDs fijos (`src/catalog/default-exercises.ts`), 3 plantillas clásicas de rutinas (`src/catalog/default-routines.ts`: PPL, Torso/Pierna, Full Body) y filtro sin tildes (`src/utils/exercise-filter.ts`).
- Contratos Zod: `HealthResponseSchema`, `auth.schema.ts`, `profile.schema.ts`, `exercises.schema.ts` y `routines.schema.ts`.

**Cómo se verificó:**

- `pnpm run build` generó `dist/index.js` (CJS), `dist/index.mjs` (ESM) y `dist/index.d.ts` vía `tsup`.
- `pnpm run test` ejecutó 9 suites de dominio (31 tests verdes: `units`, `strength`, `uuid`, `biometrics`, `metabolic`, `personal-records`, `exercises`, `routines`, `module1-entities`).

**Pendiente / no verificado:**

- Contratos Zod de los módulos 4–6 (a medida que arranque cada módulo).

### Backend API (`apps/api`) — Monolito Modular

- Estructura modular en `apps/api/src/modules/<modulo>/{domain,application,infrastructure,presentation}` siguiendo el patrón de Monolito Modular.
- Infraestructura base: `src/database/` (`DatabaseModule`, `DatabaseService`, `DrizzleUnitOfWork`, `migrate.ts`, `schema/index.ts`), `src/common/auth/` (`JwtAuthGuard`, `@CurrentUser()`), `src/common/contracts/` (`unit-of-work`, `user-preferences-initializer`, `user-profile-reader`), `DomainExceptionFilter` con todas las excepciones de `auth` y `profile` mapeadas en `DOMAIN_ERROR_HTTP_MAP`, y `ZodValidationPipe`.
- Esquema PostgreSQL: Módulo 1 (`auth.schema.ts`, `profile.schema.ts`, migración `0000`), Módulo 2 (`exercises.schema.ts`, migración `0001`) y Módulo 3 (`routines.schema.ts`: `routines` con índice único parcial de rutina activa única por usuario, `routine_days`, `routine_day_exercises`, migración `0002`), seed idempotente `db:seed` (64 ejercicios + 3 plantillas) y snapshot `db/schema.generated.sql`.
- Módulos implementados:
  - `src/modules/health/` (`/api/v1/health/live`, `/api/v1/health`).
  - `src/modules/auth/` (`/api/v1/auth/register`, `login`, `refresh`, `logout`, `me`): hashing `argon2id`, JWT access (15 min) + refresh token opaco hasheado con HMAC-SHA256 rotativo (30 días) y revocación por familia ante detección de reuso.
  - `src/modules/profile/` (`/api/v1/profile`, `onboarding`, `weights`, `weights/:id`, `preferences`): onboarding biométrico atómico (`IUnitOfWork`), historial de peso idempotente por UUID y preferencias con defaults.
  - `src/modules/exercises/` (`/api/v1/exercises`, `:id`, `:id/archive`): catálogo global + custom idempotente por UUID, filtros compartidos, soft-delete dedicado y contrato `EXERCISE_LOOKUP_CONTRACT`.
  - `src/modules/routines/` (`/api/v1/routines`, `:id`, `:id/clone`, `:id/activate`, `:id/archive`): rutinas propias + plantillas clonables, validación cross-módulo vía `EXERCISE_LOOKUP_CONTRACT`, activación atómica en `IUnitOfWork` y contrato `ROUTINE_READER_CONTRACT`.

**Cómo se verificó:**

- `pnpm run test` ejecutó 21 suites / 60 tests verdes (dominio, aplicación y mobile).
- `pnpm run lint` (0 errores/warnings), `pnpm run format:check`, `pnpm run typecheck` (4/4) y `pnpm run build` (3/3).
- `./scripts/db.sh migrate`, `./scripts/db.sh validate` (`drizzle-kit check` → `Everything's fine`), `./scripts/db.sh dump` y `pnpm --filter @forja/api db:seed` (2 corridas idempotentes).
- Verificación real E2E levantando `node apps/api/dist/main.js` contra PostgreSQL 16 (`forja_app`):
  - Módulo 1: 16 aserciones HTTP verdes.
  - Módulo 2: 9 aserciones HTTP verdes.
  - Módulo 3: 10 aserciones HTTP verdes (3 plantillas seeded, `403` al editar plantilla, clonación con activación, `422` ante ejercicio inexistente, creación custom desactivando previa, edición de días/ejercicios, reactivación y archivado).

**Pendiente / no verificado:**

- Módulos 4–6 en `apps/api` y tests automatizados de integración en `tests/integration/`.

### App Mobile (`apps/mobile`)

- Arquitectura `app → features → shared` verificada en `error` por `eslint-plugin-boundaries` ([ADR-0012](./decisions/0012-arquitectura-mobile-app-features-shared.md)).
- Infraestructura en `src/shared/`: cliente HTTP autenticado con refresh automático single-flight (`client.ts` + `authenticated-client.ts`), `authTokenStorage` (`expo-secure-store`), esquema SQLite + migraciones embebibles `0000`–`0001` (`sync_queue`, `exercises`, `exercise_secondary_muscles`, `routines`, `routine_days`, `routine_day_exercises`), `sync-engine.ts`, `useLocalMigrations`, primitivas UI (`PrimaryButton`, `TextField`, `OptionChipGroup`), `query-client.ts` y `eas.json`.
- Features implementadas:
  - `src/features/auth/` (`AuthScreen`, `useAuthController`, `useAuthBootstrap`, `useAuthStore`, `auth.remote.ts`, `auth.session.ts`).
  - `src/features/profile/` (`OnboardingScreen`, `ProfileScreen`, `useOnboardingController`, `useProfileController`, `profile.remote.ts`).
  - `src/features/exercises/` (`ExercisesScreen`, `useExercisesController`, `exercises.local.ts` con seed offline y cola `sync_queue`, `exercises.remote.ts`).
  - `src/features/routines/` (`RoutinesScreen`, `useRoutinesController`, `routines.local.ts` con seed de 3 plantillas + clonación/activación offline, `routines.remote.ts`).
  - `src/features/home/` (`HomeScreen`, `useHomeController`).
- Rutas Thin Shell en `src/app/`: `_layout.tsx` (con `useLocalMigrations` + `AuthNavigationGate`), `index.tsx`, `auth.tsx`, `onboarding.tsx`, `profile.tsx`, `exercises.tsx` y `routines.tsx`.

**Cómo se verificó:**

- `pnpm --filter @forja/mobile db:generate` generó las migraciones SQLite embebibles `0000` y `0001` + `migrations.js`.
- `pnpm run lint` (0 errores/warnings en fronteras mobile), `pnpm --filter @forja/mobile typecheck` → exit code `0`.
- `pnpm run test` ejecutó `tests/mobile/api-client.spec.ts` (1), `tests/mobile/authenticated-client.spec.ts` (2), `tests/mobile/auth-store.spec.ts` (1) y `tests/mobile/sync-engine.spec.ts` (1) — 5/5 verdes.

**Pendiente / no verificado:**

- Arranque interactivo de Metro (`pnpm run dev:mobile`) y verificación visual/manual del flujo Auth → Onboarding → Ejercicios → Rutinas en emulador o dispositivo físico Android.
- Fase 3 — Módulo 4 (Modo Gym en vivo: ejecución offline, recuperación tras cierre de app, temporizador de descanso, cierre/edición/borrado y recálculo de PRs).

# Estado del proyecto — Forja

Última actualización: **2026-12-04**

> **Regla:** este documento refleja solo lo verificado contra el código y ejecuciones reales. Si no coincide con el repo, el código tiene la razón y este archivo se corrige.

## Resumen por área

| Área                                                     | Estado | Notas                                                                                                                                                        |
| :------------------------------------------------------- | :----: | :----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo, ESLint boundaries, Prettier y CI               |   ✅   | `pnpm@9.15.0` + Turborepo + `eslint-plugin-boundaries` + GitHub Actions                                                                                      |
| Documentación, ADRs (`0001`–`0012`) y Skills             |   ✅   | `AGENTS.md`, `CLAUDE.md`, `docs/*`, 12 ADRs y 9 skills en `.claude/skills/` (`skills-lock.json`)                                                             |
| Dominio compartido (`@forja/domain`)                     |   🟡   | Enums base, conversiones `kg/lb` y `km/mi`, 1RM, volumen efectivo y contrato `HealthResponseSchema`                                                          |
| Backend API (`@forja/api`) — Monolito Modular            |   🟡   | Base completa (`DatabaseService`, `DrizzleUnitOfWork`, `DomainExceptionFilter`, `modules/health`)                                                            |
| Base de datos local (`docker-compose` + `scripts/db.sh`) |   ✅   | `forja-postgres` (PG 16) levantado, rol `forja_app` verificado en runtime y `db/schema.generated.sql` generado (0 tablas de negocio)                         |
| App Mobile (`@forja/mobile`)                             |   🟡   | Arquitectura `app → features → shared` verificada por ESLint (`HomeScreen` + `useHomeController`), NativeWind, Drizzle/Expo SQLite, SecureStore y `eas.json` |
| Módulo 1 — Auth y Perfil Biométrico                      |   ⬜   | Pendiente (próxima fase)                                                                                                                                     |
| Módulo 2 — Biblioteca de Ejercicios                      |   ⬜   | Pendiente                                                                                                                                                    |
| Módulo 3 — Gestión de Rutinas                            |   ⬜   | Pendiente                                                                                                                                                    |
| Módulo 4 — Ejecución en Vivo (Modo Gym)                  |   ⬜   | Pendiente                                                                                                                                                    |
| Módulo 5 — Actividad Diaria y Cardio                     |   ⬜   | Pendiente                                                                                                                                                    |
| Módulo 6 — Dashboard, Historial y Progreso               |   ⬜   | Pendiente                                                                                                                                                    |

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
- Cálculos `estimateOneRepMax` (Epley) y `calculateEffectiveSetVolume` (excluyendo `CALENTAMIENTO`) en `src/calculations/strength.ts`.
- Contrato `HealthResponseSchema` en `src/contracts/health.schema.ts`.

**Cómo se verificó:**

- `pnpm run build` generó `dist/index.js` (CJS), `dist/index.mjs` (ESM) y `dist/index.d.ts` vía `tsup`.
- `pnpm run test` ejecutó `tests/domain/units.spec.ts` (3 tests) y `tests/domain/strength.spec.ts` (3 tests) — 6/6 verdes.

**Pendiente / no verificado:**

- Fórmulas metabólicas (TMB, METs por disciplina de cardio, calorías por pasos y musculación), detección de PRs y contratos Zod de los módulos 1–6.

### Backend API (`apps/api`) — Monolito Modular

- Estructura modular en `apps/api/src/modules/<modulo>/{domain,application,infrastructure,presentation}` siguiendo el patrón de Monolito Modular.
- Infraestructura base: `src/database/` (`DatabaseModule`, `DatabaseService`, `DrizzleUnitOfWork` con `AsyncLocalStorage` y retención de eventos `EventEmitter2`, `migrate.ts`, `schema/index.ts`), `src/common/contracts/unit-of-work.contract.ts`, `src/common/filters/domain-exception.filter.ts` y `src/common/pipes/zod-validation.pipe.ts`.
- Módulo de referencia inicial `src/modules/health/` con `CheckHealthUseCase`, `DrizzleHealthProbe` y `HealthController` (`/api/v1/health/live` y `/api/v1/health`).

**Cómo se verificó:**

- `pnpm run test` ejecutó `tests/application/check-health.spec.ts` (2/2 tests verdes con mock plano de `IHealthDatabaseProbe`).
- `./scripts/db.sh validate` (`drizzle-kit check`) → `Everything's fine`.
- Arranque real de `node apps/api/dist/main.js` + `curl` contra PostgreSQL 16 en Docker con rol limitado `forja_app`:
  - `GET /api/v1/health/live` → `HTTP 200` (`{"status":"ok","service":"forja-api",...}`).
  - `GET /api/v1/health` → `HTTP 200` (`{"status":"ok","checks":{"database":{"status":"up","latencyMs":56}}}`).
  - Verificado también `HTTP 503` con `checks.database.status = "down"` cuando Postgres está detenido.

**Pendiente / no verificado:**

- Diseño/auditoría del modelo de datos y primera migración SQL (Módulo 1 Auth + Perfil).
- Tests de integración contra PostgreSQL real.

### App Mobile (`apps/mobile`)

- Arquitectura `app → features → shared` verificada en `error` por `eslint-plugin-boundaries` ([ADR-0012](./decisions/0012-arquitectura-mobile-app-features-shared.md)).
- Infraestructura en `src/shared/` (`api/`, `db/`, `storage/`, `ui/`, `hooks/`, `lib/`) + `eas.json` configurado para `.apk` Android.
- Feature de referencia inicial `src/features/home/` (`HomeScreen` + `useHomeController` consumiendo `@forja/domain`, expuesta solo vía `index.ts`) montada desde `src/app/index.tsx` (Thin Shell).

**Cómo se verificó:**

- `pnpm --filter @forja/mobile typecheck` → exit code `0`.
- `pnpm run test` ejecutó `tests/mobile/api-client.spec.ts` (1/1 verde).

**Pendiente / no verificado:**

- Arranque interactivo de Metro (`pnpm run dev:mobile`) y renderizado en emulador/dispositivo físico Android.
- Generación de primera migración local SQLite (`pnpm --filter @forja/mobile db:generate`).

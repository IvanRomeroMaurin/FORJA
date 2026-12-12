# Estado del proyecto — Forja

Última actualización: **2026-12-11**

> **Regla:** este documento refleja solo lo verificado contra el código y ejecuciones reales. Si no coincide con el repo, el código tiene la razón y este archivo se corrige.

## Resumen por área

| Área                                                     | Estado | Notas                                                                                                                                                                                                                      |
| :------------------------------------------------------- | :----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo, ESLint boundaries, Prettier y CI               |   ✅   | `pnpm@9.15.0` + Turborepo + `eslint-plugin-boundaries` + GitHub Actions                                                                                                                                                    |
| Documentación, ADRs (`0001`–`0012`) y Skills             |   ✅   | `AGENTS.md`, `CLAUDE.md`, `docs/*`, 12 ADRs y 9 skills en `.claude/skills/` (`skills-lock.json`)                                                                                                                           |
| Dominio compartido (`@forja/domain`)                     |   ✅   | Enums, `kg/lb`, `km/mi`, `generateUuidV7`, biometría, 1RM, volumen efectivo, metabólicas, PRs, 64 ejercicios, 3 plantillas de rutinas y contratos M1–M4                                                                    |
| Backend API (`@forja/api`) — Monolito Modular            |   🟡   | Base + `health`, `auth`, `profile`, `exercises`, `routines` y `workouts` (sesiones idempotentes, calorías por RPE, recálculo de PRs en create/edit/delete)                                                                 |
| Base de datos local (`docker-compose` + `scripts/db.sh`) |   ✅   | `forja-postgres` (PG 16) levantado, migraciones `0000`–`0006` (17 tablas) aplicadas, seed (64 ejercicios + 3 plantillas) y `db/schema.generated.sql` al día                                                                |
| App Mobile (`@forja/mobile`)                             |   🟡   | Expo SDK 58, `app → features → shared`, SQLite `0000`–`0005` + `sync_queue`, UI dark carbón + naranja (`#FF6B2C`) con tarjetas, mapa de ruta GPS y gráficos, 4 tabs + botón central (+), editor de rutinas y Modo Gym vivo |
| Módulo 1 — Auth y Perfil Biométrico                      |   ✅   | `@forja/domain` + `apps/api` (E2E en PG 16) + `apps/mobile` (verificado en Android real con Expo Go SDK 58; rediseñado en UI dark carbón y naranja)                                                                        |
| Módulo 2 — Biblioteca de Ejercicios                      |   ✅   | Catálogo de 64 ejercicios + PG `0001`/seed + API E2E + SQLite offline + búsqueda, `BottomSheet` de filtros/detalle y creación custom en mobile                                                                             |
| Módulo 3 — Gestión de Rutinas                            |   ✅   | 3 plantillas + PG `0002`/seed + API E2E + SQLite `0001` offline + pantalla `RoutineDetailScreen` con días, ejercicios resueltos y editor offline completo                                                                  |
| Módulo 4 — Ejecución en Vivo (Modo Gym)                  |   🟡   | `@forja/domain` + PG `0003` + API E2E (15 aserciones) + SQLite `0002` + `LiveWorkoutScreen`/`WorkoutDetailScreen` offline; pendiente prueba física en modo avión                                                           |
| Módulo 5 — Actividad Diaria y Cardio                     |   🟡   | Probado OK en Expo Go. GPS en segundo plano y contador local de pasos (`LocalRecordingClient`) implementados en código y config; pendiente probarlos en un Development Build / APK                                         |
| Módulo 6 — Dashboard, Historial y Progreso               |   ✅   | `@forja/domain` + tab Historial + pantalla Progreso + racha en `Hoy`, offline desde SQLite; probado OK en teléfono (Expo Go)                                                                                               |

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
- Contratos Zod: `HealthResponseSchema`, `auth.schema.ts`, `profile.schema.ts`, `exercises.schema.ts`, `routines.schema.ts`, `workouts.schema.ts` y `activity.schema.ts` (cardio con intervalos, pasos diarios, `ACTIVITY_LIMITS`).
- Módulo 6 en `src/calculations/progress.ts`: aritmética de claves `YYYY-MM-DD` (`addDaysToDateKey`, `startOfWeekDateKey`, semana lunes-domingo), `resolveActiveDays` + `calculateStreak` (la racha no se rompe mientras hoy esté pendiente), `summarizeWeek`, `buildWeeklyVolumeSeries`, `totalCardioByDiscipline` y `buildExerciseProgress` (excluye `CALENTAMIENTO` y series sin completar).
- `computeCardioMetrics` (`src/calculations/cardio.ts`): ritmo, velocidad y calorías de cardio en un solo lugar, usado por la API y por el modo offline del teléfono.

**Cómo se verificó:**

- `pnpm run build` generó `dist/index.js` (CJS), `dist/index.mjs` (ESM) y `dist/index.d.ts` vía `tsup`.
- `pnpm run test` ejecutó 9 suites de dominio (31 tests verdes: `units`, `strength`, `uuid`, `biometrics`, `metabolic`, `personal-records`, `exercises`, `routines`, `module1-entities`).

**Pendiente / no verificado:**

- Contratos Zod del módulo 6 (cuando arranque).

### Backend API (`apps/api`) — Monolito Modular

- Estructura modular en `apps/api/src/modules/<modulo>/{domain,application,infrastructure,presentation}` siguiendo el patrón de Monolito Modular.
- Infraestructura base: `src/database/` (`DatabaseModule`, `DatabaseService`, `DrizzleUnitOfWork`, `migrate.ts`, `pg-pool.config.ts`, `schema/index.ts`), `src/common/auth/` (`JwtAuthGuard`, `@CurrentUser()`), `src/common/contracts/` (`unit-of-work`, `user-preferences-initializer`, `user-profile-reader`), `DomainExceptionFilter` con todas las excepciones de `auth` y `profile` mapeadas en `DOMAIN_ERROR_HTTP_MAP`, y `ZodValidationPipe`.
- Empaquetado de producción para Fly.io: `Dockerfile` multi-stage en raíz (`node:22-bookworm-slim`), `.dockerignore`, `fly.toml` (región `gru`, `release_command` con `migrate.js` + `seed-*.js`, healthcheck `/api/v1/health/live`, VM mínima `256mb` + `swap_size_mb = 256`), soporte para `PORT` + `API_HOST` (`0.0.0.0`) y `DATABASE_SSL`.
- Esquema PostgreSQL: Módulo 1 (`auth.schema.ts`, `profile.schema.ts`, migración `0000`), Módulo 2 (`exercises.schema.ts`, migración `0001`), Módulo 3 (`routines.schema.ts`, migración `0002`) y Módulo 4 (`workouts.schema.ts`: `workout_sessions`, `workout_session_exercises`, `workout_sets`, `personal_records`, migración `0003`), seed idempotente `db:seed` (64 ejercicios + 3 plantillas) y snapshot `db/schema.generated.sql`.
- Módulos implementados:
  - `src/modules/health/` (`/api/v1/health/live`, `/api/v1/health`).
  - `src/modules/auth/` (`/api/v1/auth/register`, `login`, `refresh`, `logout`, `me`): hashing `argon2id`, JWT access (15 min) + refresh token opaco hasheado con HMAC-SHA256 rotativo (30 días) y revocación por familia ante detección de reuso.
  - `src/modules/profile/` (`/api/v1/profile`, `onboarding`, `weights`, `weights/:id`, `preferences`): onboarding biométrico atómico (`IUnitOfWork`), historial de peso idempotente por UUID y preferencias con defaults.
  - `src/modules/exercises/` (`/api/v1/exercises`, `:id`, `:id/archive`): catálogo global + custom idempotente por UUID, filtros compartidos, soft-delete dedicado y contrato `EXERCISE_LOOKUP_CONTRACT`.
  - `src/modules/routines/` (`/api/v1/routines`, `:id`, `:id/clone`, `:id/activate`, `:id/archive`): rutinas propias + plantillas clonables, validación cross-módulo vía `EXERCISE_LOOKUP_CONTRACT`, activación atómica en `IUnitOfWork` y contrato `ROUTINE_READER_CONTRACT`.
  - `src/modules/activity/` (`POST/GET /api/v1/cardio`, `GET/PATCH/DELETE /api/v1/cardio/:id`, `PUT /api/v1/steps/:date`, `GET /api/v1/steps?from=&to=`): cardio idempotente por UUID con snapshot de peso y calorías por MET/RPE, intervalos con borrado en cascada, upsert diario de pasos atómico por `(user_id, date)` con distancia y calorías estimadas desde el snapshot biométrico (`USER_PROFILE_READER_CONTRACT`). Ritmo y velocidad no se persisten: se derivan al leer.
  - `src/modules/workouts/` (`/api/v1/workouts`, `personal-records`, `exercises/:exerciseId/last-performance`, `:id`): guardado idempotente offline-first, cálculo de volumen efectivo excluyendo `CALENTAMIENTO`, calorías por RPE con snapshot de peso corporal, detección y recálculo transaccional de PRs (`MAX_WEIGHT` y `MAX_ESTIMATED_1RM`) en alta, edición y borrado.

**Cómo se verificó:**

- `pnpm run test` ejecutó 23 suites / 66 tests verdes (dominio, aplicación y mobile).
- `pnpm run lint` (0 errores/warnings), `pnpm run format:check`, `pnpm run typecheck` (4/4) y `pnpm run build` (3/3).
- `./scripts/db.sh migrate`, `./scripts/db.sh validate` (`drizzle-kit check` → `Everything's fine`), `./scripts/db.sh dump` y `pnpm --filter @forja/api db:seed` (2 corridas idempotentes).
- Verificación Docker local (`forja-api:test`): `release_command` (`migrate.js` + `seed-exercises.js` + `seed-routines.js`) verde contra PostgreSQL 16 y servidor HTTP respondiendo `200` en `/api/v1/health/live` y `/api/v1/health` (`database: up`).
- Verificación real E2E contra PostgreSQL 16 (`forja_app`):
  - Módulo 1: 16 aserciones HTTP verdes.
  - Módulo 2: 9 aserciones HTTP verdes.
  - Módulo 3: 10 aserciones HTTP verdes.
  - Módulo 5: 24 aserciones HTTP verdes (cardio create/idempotencia/403 por UUID ajeno/400/401, ritmo/velocidad/calorías derivados, intervalos, PATCH con peso histórico y reemplazo de intervalos, DELETE con cascada, pasos con `409` sin perfil, upsert que conserva el id, fecha inexistente `400`, rango de fechas y aislamiento entre usuarios).
  - Módulo 4: 15 aserciones HTTP verdes (exclusión de `CALENTAMIENTO` en volumen y PRs, calorías por RPE, idempotencia por UUID, `last-performance`, recálculo de PR en `PATCH` y rollback de PR en `DELETE`, `422` ante ejercicio inexistente, `404` ante sesión inexistente).

**Pendiente / no verificado:**

- Módulo 6 en `apps/api` y tests automatizados de integración en `tests/integration/` (el E2E del módulo 5 se corrió con un script descartable, no está versionado).

### App Mobile (`apps/mobile`)

- Actualizada a **Expo SDK 58** (`expo@~58.1.1`, `expo-router@~58.0.34`, `@expo/metro-runtime@~58.0.18`, `lucide-react-native`, `react-native-svg`) para correr en Android físico con Expo Go SDK 58.
- Arquitectura `app → features → shared` verificada en `error` por `eslint-plugin-boundaries` ([ADR-0012](./decisions/0012-arquitectura-mobile-app-features-shared.md)).
- Sistema visual en `src/shared/ui/` y `tailwind.config.js` (rediseño de diciembre 2026): fondo carbón (`#121212`), tarjetas `#1E1E1E` con esquinas amplias (`rounded-2xl`) y sin bordes, acento naranja (`#FF6B2C`) y un color por tipo de actividad (fuerza naranja, cardio azul `#3DA9FC`, pasos amarillo `#F2C94C`). Primitivas: `Card`, `SectionHeader`, `ScreenHeader`, `StatStrip` (una tarjeta por métrica), `ListRow` (fila en tarjeta), `PrimaryButton`, `TextField`, `SegmentedControl`, `UnderlineTabs` (ahora píldoras), `BottomSheet`, `ActionSheet`, `TabBar` y gráficos SVG (`ProgressRing`, `BarChart`, `LineChart`) sobre `react-native-svg`. Íconos Lucide, `tabular-nums` en métricas.
- Tema claro/oscuro/sistema (diciembre 2026): `tokens.ts` define dos paletas; Tailwind lee variables CSS (`--c-*`) inyectadas con `vars()` en el layout raíz y `UI_COLORS` se reescribe con `applyTheme` (el árbol se remonta por `key={scheme}`). Preferencia persistida en `expo-secure-store` (`theme.store.ts`) y selector en Perfil → Apariencia. `StatStrip` pasó a una sola tarjeta con divisores y `CardioLiveScreen` muestra tiempo y distancia a pantalla completa estilo Strava. Criterio extendido a todas las pantallas vía primitivas: `ScreenHeader` compacto con título centrado y línea fina, `UnderlineTabs` con subrayado naranja (píldoras con contorno si es scrollable), `ListRow` a ancho completo con divisores y `TabBar` con línea superior. Verificado: typecheck, lint, tests y `expo export` Android; **pendiente verificación visual en dispositivo** (modo claro en todas las pantallas).
- Infraestructura en `src/shared/`: cliente HTTP autenticado con refresh automático single-flight (`client.ts` + `authenticated-client.ts`), `authTokenStorage` (`expo-secure-store`), esquema SQLite + migraciones embebibles `0000`–`0002` (`sync_queue`, `exercises`, `exercise_secondary_muscles`, `routines`, `routine_days`, `routine_day_exercises`, `workout_sessions`, `workout_session_exercises`, `workout_sets`, `personal_records`), `sync-engine.ts`, `useLocalMigrations`, `query-client.ts` y `eas.json`.
- Features implementadas:
  - `src/features/auth/` (`AuthScreen` con tabs Login/Registro, `useAuthController`, `useAuthBootstrap`, `useAuthStore`, `auth.remote.ts`, `auth.session.ts`).
  - `src/features/profile/` (`OnboardingScreen` con fecha Día/Mes/Año + `SegmentedControl`, `ProfileScreen` con `StatStrip` Peso/TMB/TDEE, registro rápido de peso, unidades, steppers de metas y cierre de sesión con confirmación, `useOnboardingController`, `useProfileController`, `profile.remote.ts`).
  - `src/features/exercises/` (`ExercisesScreen` con buscador, `BottomSheet` de filtros, detalle con notas de ejecución/archivo y creación custom, `useExercisesController`, `exercises.local.ts`, `exercises.remote.ts`).
  - `src/features/routines/` (`RoutinesScreen` con `UnderlineTabs` Mis rutinas / Plantillas + `BottomSheet` de creación; `RoutineDetailScreen` y `useRoutineDetailController` con tabs de días, resolución de nombres de ejercicios desde SQLite, editor offline completo, botón `Entrenar este día`, clonación, activación y archivo; `routines.local.ts`, `routines.remote.ts`).
  - `src/features/workouts/` (`LiveWorkoutScreen`, `WorkoutDetailScreen`, `useLiveWorkoutController`, `useWorkoutDetailController`, `workouts.local.ts`, `workouts.remote.ts` — Modo Gym en vivo 100% offline con persistencia inmediata por cambio para recuperación ante cierre de app, temporizador de descanso por timestamp con vibración y `−15s / +15s / Saltar`, referencia de última marca, tipos `EFECTIVA / CALENTAMIENTO / FALLO / DROPSET`, edición/borrado con recálculo local de PRs y sincronización en cola).
  - `src/features/activity/` (`StepsTodayCard` y `CardioHomeSection` en `Hoy`, `CardioLiveScreen`, `CardioFormScreen`, `CardioDetailScreen`; controllers `useStepsTodayController`, `useCardioLiveController`, `useCardioFormController`, `useCardioDetailController`; `activity.local.ts` con escrituras serializadas y borrado explícito de hijos; `activity.remote.ts` con sync por `sync_queue` y pull de lo reciente; reloj por timestamps en `store/cardio-clock.ts`; `data/device-steps.ts` + módulo Expo local `modules/local-steps/` sobre Android `LocalRecordingClient` sincronizando últimos 7 días). Rutas `app/cardio/{live,new,[id]}.tsx`.
  - `src/features/progress/` (`StreakWeekSection` en `Hoy`, `HistoryScreen` como tab `Historial` con vista semana/mes y detalle/edición/borrado vía las pantallas existentes, `ProgressScreen` con PRs por ejercicio, volumen semanal de 8 semanas y totales de cardio por disciplina). Todo se calcula en el teléfono desde SQLite con funciones del dominio; no hay endpoints ni migraciones nuevas. Rutas `app/progress.tsx` y `app/(tabs)/history.tsx`.
  - `src/features/home/` (`HomeScreen` y `useHomeController` — tab `Hoy` con banner de recuperación de sesión en curso, `StatStrip` real, acceso directo a entrenar días de la rutina activa o entrenamiento libre y listado de sesiones recientes).
- Navegación: tabs `Hoy`, `Historial`, `Rutinas`, `Perfil` con botón central (+) que abre una hoja con Entrenar, Cardio en vivo y Cargar cardio; la biblioteca de ejercicios es una pantalla propia (`app/exercises.tsx`) accesible desde `Rutinas`.
- Rutas Thin Shell en `src/app/`: `_layout.tsx` (`SafeAreaProvider` + `useLocalMigrations` + `AuthNavigationGate`), `(tabs)/_layout.tsx` (`Hoy`, `Rutinas`, `Ejercicios`, `Perfil`), `(tabs)/index.tsx`, `(tabs)/routines.tsx`, `(tabs)/exercises.tsx`, `(tabs)/profile.tsx`, `routine/[id].tsx`, `workout/live.tsx`, `workout/[id].tsx`, `auth.tsx` y `onboarding.tsx`.

**Cómo se verificó:**

- `pnpm --filter @forja/mobile db:generate` generó las migraciones SQLite embebibles `0000`–`0006` + `migrations.js`.
- `pnpm run lint` (0 errores/warnings en fronteras mobile), `pnpm run format:check` → exit code `0`, `pnpm run typecheck` → exit code `0`, `pnpm run build` → exit code `0`.
- `pnpm run test` ejecutó 36 suites / 189 tests verdes (incluyendo los tests de `reports`, `routine-schedule`, `cardio-route` con simplificación RDP y `computeRouteBounds`, `share-card`, mobile `api-client`, `authenticated-client`, `auth-store`, `sync-engine`, `cardio-clock`, `activity-helpers`, `gps-track`, `local-events`, `calendar-cells` y config de runtime API).
- Las migraciones SQLite `0000`–`0003` se aplicaron en orden sobre un SQLite en memoria con `PRAGMA foreign_keys = ON`: el borrado de una sesión elimina sus intervalos y el índice único `(user_id, date)` de pasos rechaza duplicados.
- `expo export --platform android` compiló el bundle Hermes `.hbc` con exit code `0`.
- Flujo funcional base M1–M3 probado en dispositivo físico Android (Expo Go SDK 58) contra API local (`http://172.0.233.222:3000/api/v1`).

**Pendiente / no verificado:**

- Módulo 6 probado en el teléfono (Expo Go): racha, resumen semanal, historial semana/mes y progreso OK.
- El historial y la racha se actualizan al instante al cargar/sincronizar pasos o cerrar un cardio mediante el bus local (`src/shared/lib/local-events.ts`), además de recargarse al enfocar o desbloquear la app (`AppState`).
- El rediseño visual (paleta, tarjetas, gráficos, navegación) no se probó en el teléfono; solo typecheck, lint, tests y bundle Hermes. Las pantallas de gym en vivo, detalle, rutinas, perfil y ejercicios heredaron el nuevo estilo por las primitivas y por reemplazos de clases, así que conviene revisarlas una por una.
- Decisión acordada: GPS (en segundo plano con `expo-task-manager`) y contador propio de pasos (sin depender de Google Fit ni Health Connect) se prueban en la etapa del Development Build / `.apk`.
- GPS en segundo plano y contador local de pasos:
  - **Pasos (verificado en Samsung Android):** `LocalRecordingClient` contó pasos en segundo plano sin Google Fit ni Health Connect. Se sumó además lectura **en vivo paso a paso** en `LocalStepsModule.kt` (`Sensor.TYPE_STEP_COUNTER` con fallback a `TYPE_STEP_DETECTOR`, activo solo mientras `Hoy` está en pantalla), refresco automático por `AppState` y política estrictamente monotónica en `health-steps-policy.ts`.
  - **GPS (verificado en Samsung Android):** engancha en vivo (`Location.watchPositionAsync` + servicio en primer plano). Se sumó captura de puntos de recorrido (`route_points` en PG `0006` + `route_points_json` en SQLite `0005`), **mapa interactivo nativo** con `@maplibre/maplibre-react-native` v11 sobre tiles vectoriales gratuitos de **OpenFreeMap** con botón para alternar **Oscuro (`dark`) / Claro (`liberty`)**, fallback inline offline y fallback SVG en Expo Go, **parciales por km/milla** (`CardioSplitsCard` + `computeCardioSplits` + `computeRouteBounds` en `@forja/domain`) y pasos en vivo durante Caminata/Trote/Sprint. Versión móvil en `app.json` subida a `0.3.0` para el nuevo binario con MapLibre.
  - **Reportes diario, semanal y mensual + hub unificado en `Historial`:** `summarizePeriodReport` y `groupDailyPointsByWeek` en `@forja/domain` incorporan gasto calórico basal diario (TMB Mifflin-St Jeor desde el perfil biométrico) + ejercicio (Fuerza + Cardio + Pasos) = gasto calórico total (sin contar días futuros); tarjeta **Resumen de hoy** (`DailySummaryCard`) en `Hoy`, tab **Historial → Calendario** (resumen calórico por día seleccionado) y tab **Historial → Reportes** (`Diario / Semanal / Mensual`, con desglose diario de todos los días transcurridos).
  - **Carga retroactiva y edición de duración/fecha en musculación:** botón **Cargar entrenamiento** en el menú `+` (`/workout/live?mode=manual`) con fecha (`Hoy / Ayer / AAAA-MM-DD`), duración real editable (`30 / 45 / 60 / 75 / 90 min` o libre, sin disparar temporizador de descanso) y carga rápida desde la rutina activa; además, la hoja de cierre de sesiones en vivo y la edición en `WorkoutDetailScreen` permiten corregir fecha y duración real recalculando calorías local y remotamente (`startedAt` / `finishedAt`).
  - **Sesión y perfil offline-first al abrir sin internet:** `authUserCache` y `profileOverviewCache` en `SecureStore`; `bootstrapAuthSession` autentica al instante desde caché y solo cierra sesión ante `401`/`403` real del servidor (nunca ante cortes de red o `5xx`), y `profileRemote.getOverview()` cae automáticamente al perfil cacheado para conservar TMB basal, peso y unidades sin conexión.
  - **Precisión GPS en esquinas:** muestreo a `1 s`, `MAX_ACCEPTED_ACCURACY_METERS = 25 m`, piso de ruido acotado (`2–5 m`), simplificación top-K tipo Ramer-Douglas-Peucker en `downsampleRoutePoints` (preserva giros de 90°) y `tolerance={0}` en MapLibre `GeoJSONSource`.
  - **Planificación inteligente de rutinas ("Te toca hoy" + día opcional L–D):** `scheduledWeekday` opcional (`1–7`, ISO-8601) en `routine_days` (PG `0007` + SQLite `0006`), selector `L/M/X/J/V/S/D` en `RoutineDetailScreen` y resolución automática `resolveNextRoutineDay` en `@forja/domain` destacada en `HomeScreen` (prioriza día programado para hoy y cae a rotación secuencial desde la última sesión completada).
  - **Compartir resumen con foto estilo Strava (Cardio y Gym):** `ShareSummaryModal` + `ShareSummaryCard` (`src/shared/ui/`) + `share-card.ts` (`expo-image-picker`, `react-native-view-shot`, `expo-sharing`). Permite sacar foto con cámara, elegir de galería o usar fondo oscuro Forja en formato Story 9:16 o Cuadrada 1:1, superponiendo estadísticas y el recorrido GPS en Cardio o volumen/series/ejercicios/PRs en Gym.
  - **EAS Update (`expo-updates`):** configurado en `app.json` (`runtimeVersion: appVersion`) y `eas.json` (`channel` por perfil) para futuras actualizaciones OTA de JS/UI en segundos.
- El motor de sync recorre toda la cola con cada `flush`; un motor sin handler para un item le suma un intento fallido. Ya pasaba con rutinas, ejercicios y entrenamientos y ahora también aplica a actividad (los items se reintentan igual, solo infla `attempts`).
- Prueba física en teléfono Android de Modo Gym en vivo en modo avión (recuperación tras matar app + sincronización de sesiones y PRs al recuperar red).
- Cierre del MVP: generar el Development Build (`eas build --profile development --platform android`), probar GPS y el contador local de pasos en el teléfono, y luego el APK `preview`.

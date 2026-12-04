# Plan de Alcance v1 (MVP) — Forja

> **Estado del documento:** Revisado y validado (2026-12-04). Listo para iniciar diseño de esquema y desarrollo fase por fase.

## 1. Definición de "terminado" (MVP v1)

El MVP v1 de **Forja** está terminado cuando un usuario puede **registrarse y completar su perfil biométrico, elegir o armar una rutina de musculación, ejecutar una sesión completa en el gimnasio sin conexión a internet (registrando series, descanso, recuperación tras cierre de app y nuevos PRs), registrar una sesión de cardio (en vivo o manual) y sus pasos del día, editar o borrar sesiones pasadas recalculando PRs, y ver su progreso sincronizado en el historial y dashboard al recuperar conexión**, instalado como `.apk` en Android.

### Prioridades

- **P0:** Sin esto no existe el recorrido mínimo del MVP.
- **P1:** Entra en v1, pero puede simplificarse en una primera iteración.
- **P2:** Entra después de completar P0 y P1.
- **Idea tentativa:** Queda explícitamente **afuera** de v1 (evita _scope creep_).

---

## 2. Punto de partida (estado real del repositorio)

| Área                                 | Estado hoy                                                                                                             | Qué falta para v1                                                                               |
| :----------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| Monorepo y CI                        | Configurado (`pnpm`, Turborepo, ESLint fronteras API+Mobile, CI, Docker PG verificado)                                 | Mantener verde en cada PR                                                                       |
| Dominio compartido (`@forja/domain`) | Enums base, conversiones `kg/lb` y `km/mi`, 1RM, volumen efectivo y `HealthResponseSchema`                             | Fórmulas metabólicas (TMB/METs/pasos/musculación por RPE), detección PRs y contratos Zod        |
| Backend (`apps/api`)                 | Esqueleto NestJS Monolito Modular (`modules/health`, `common/contracts`, `DomainExceptionFilter`, `DrizzleUnitOfWork`) | Tablas PG (auditadas por módulo), Auth JWT+Argon2, módulos funcionales y sync idempotente       |
| Mobile (`apps/mobile`)               | Arquitectura `app → features → shared` verificada por ESLint + NativeWind + SQLite/Drizzle + SecureStore               | Migraciones locales, motor de sync offline, pantallas y sensores nativos                        |
| Auth y Perfil Biométrico             | No iniciado                                                                                                            | Registro, login, refresh rotativo, logout, onboarding biométrico, peso histórico y preferencias |
| Ejercicios y Rutinas                 | No iniciado                                                                                                            | Seed catálogo, buscador/filtros, ejercicios custom, plantillas y editor de rutinas              |
| Modo Gym en vivo                     | No iniciado                                                                                                            | Ejecución offline, recuperación de sesión activa, timer descanso, cierre, edición/borrado y PRs |
| Cardio y Pasos                       | No iniciado                                                                                                            | Health Connect pasos, carga manual, en vivo con GPS, intervalos/sprints                         |
| Dashboard e Historial                | No iniciado                                                                                                            | Pantalla Hoy (con racha), calendario/historial, evolución de PRs y volumen semanal              |

---

## 3. Reglas numéricas y límites transversales (`@forja/domain`)

Estas cotas rigen validación en `apps/api` y `apps/mobile` sin excepciones:

- **Contraseña:** mínimo `8` caracteres, máximo `128`.
- **Perfil biométrico:** edad mínima `13` años (calculada desde fecha de nacimiento), altura `100`–`250` cm, peso corporal `25`–`300` kg.
- **Preferencias:** meta diaria de pasos `1.000`–`50.000` (default `8.000`), días objetivo de entrenamiento semanal `1`–`7` (default `4`).
- **Musculación:** peso levantado `0`–`1.000` kg, repeticiones `1`–`200`, descanso sugerido `15`–`600` segundos (default `90` s), RPE `1`–`10` (entero, opcional).
- **Calorías en musculación (Compendium of Physical Activities):** `kcal = MET × pesoKg × (duracionMin / 60)`, donde `MET = 3.5` (RPE 1–4, ligero), `5.0` (RPE 5–7 o sin RPE, moderado) y `6.0` (RPE 8–10, vigoroso).
- **Récords personales (PRs):** se evalúan únicamente sobre series completadas con `setType !== 'CALENTAMIENTO'`, `weightKg > 0` y `reps >= 1`. Se detectan dos tipos independientes por ejercicio: **mayor peso máximo absoluto** (`MAX_WEIGHT`) y **mayor 1RM estimado por Epley** (`MAX_ESTIMATED_1RM`).

---

## 4. Módulos y alcance

### Módulo 0. Cimientos técnicos y sincronización offline — P0

Infraestructura base que desbloquea todos los módulos de entrenamiento.

- **P0 · Motor de migraciones locales SQLite y cola de sincronización.** Tabla local de operaciones pendientes (`sync_queue` / flags por registro), UUID generados en cliente y envío idempotente al recuperar red.
- **P0 · Cliente HTTP autenticado en Mobile.** Interceptor de `accessToken` + refresco automático transparente usando `refreshToken` en `SecureStore`; ante revocación limpia sesión y redirige a login.
- **Ideas tentativas:** Resolución avanzada de conflictos campo a campo multi-dispositivo en tiempo real (WebSockets).

### Módulo 1. Autenticación y Perfil Biométrico — P0

Acceso propio sin terceros ni dependencias de email en v1, y captura de datos biométricos necesarios para cálculos metabólicos.

- **P0 · Registro e inicio de sesión propio.** Email + contraseña (8–128 chars), hash `argon2id`, access token JWT (15 min) + refresh token rotativo persistido hasheado en DB (30 días) con revocación por familia ante detección de reuso.
- **P0 · Cierre de sesión.** Revoca el refresh token actual en servidor y limpia `SecureStore`.
- **P0 · Onboarding biométrico obligatorio.** Captura fecha de nacimiento (edad ≥ 13), sexo biológico, altura (100–250 cm), peso actual (25–300 kg) y nivel de actividad base (`SEDENTARIO`, `MODERADO`, `ACTIVO`).
- **P0 · Historial de peso corporal.** Cada actualización inserta un registro histórico con fecha; las sesiones pasadas conservan el peso/calorías del momento en que se hicieron.
- **P0 · Preferencias de usuario.** Unidades (`kg`/`lb`, `km`/`mi`), meta diaria de pasos (default 8.000) y días objetivo de entrenamiento semanal (default 4).
- **Ideas tentativas:** Recuperación de contraseña por email transaccional (diferida a post-v1), login con Google/Apple, 2FA, múltiples perfiles por dispositivo.

### Módulo 2. Biblioteca de Ejercicios (Musculación) — P0

Catálogo base listo para usar offline desde el primer inicio + personalización.

- **P0 · Catálogo precargado (seed).** Base inicial curada (~60–80 ejercicios clásicos) con grupo muscular principal, secundarios, tipo (`COMPUESTO` / `AISLAMIENTO`), equipamiento y descripción breve de ejecución. Sincronizado a SQLite local.
- **P0 · Buscador rápido y filtros combinados.** Filtrado offline por texto, grupo muscular, tipo y equipamiento.
- **P0 · Ejercicios personalizados.** El usuario puede crear, editar y archivar ejercicios propios (visibles solo para su cuenta) desde offline.
- **Ideas tentativas:** Videos/GIFs embebidos de técnica, ejercicios comunitarios públicos.

### Módulo 3. Gestión de Rutinas de Musculación — P0

Organización de entrenamientos por días a partir de plantillas o desde cero.

- **P0 · Creador y editor de rutinas propias.** Nombre, días (ej. Día 1: Empuje), agregar/reordenar/quitar ejercicios, definir series objetivo, rango de repeticiones (ej. 8–12) y descanso sugerido (15–600 s).
- **P0 · Rutina activa.** Marcar una rutina como activa para acceso directo desde la pantalla Hoy.
- **P1 · Plantillas prearmadas y clonación.** Divisiones clásicas (_Push/Pull/Legs_, _Torso/Pierna_, _Full Body_) listas para clonar y adaptar sin modificar la plantilla base.
- **Ideas tentativas:** Compartir rutinas por link/QR entre amigos, periodización por mesociclos.

### Módulo 4. Ejecución de Entrenamiento en Vivo (Modo Gym) — P0

El corazón operativo de la app: diseñado para usarse con una sola mano y sin internet.

- **P0 · Inicio de sesión (rutina activa o libre).** Abre la sesión localmente en SQLite + Zustand al instante.
- **P0 · Recuperación de sesión activa tras cierre de app.** Cada serie completada y cambio de ejercicio se persiste inmediatamente en SQLite; si el SO cierra la app en segundo plano, al reabrir ofrece retomar la sesión en curso sin pérdida de datos.
- **P0 · Registro serie por serie y tipos de serie.** Carga rápida de peso, repeticiones y check de serie completada. Tipos: `CALENTAMIENTO`, `EFECTIVA`, `DROPSET`, `FALLO`. `CALENTAMIENTO` nunca suma volumen efectivo ni genera PR.
- **P0 · Referencia histórica en pantalla.** Muestra peso y repeticiones de la última sesión completada del mismo ejercicio.
- **P0 · Temporizador de descanso integrado.** Cuenta regresiva automática al marcar serie completada con alerta/vibración local (basada en timestamp + `expo-notifications` para funcionar en background).
- **P0 · Flexibilidad en vivo.** Agregar/quitar series extra, saltear o reemplazar un ejercicio en la sesión actual sin alterar la plantilla de rutina.
- **P0 · Cierre y resumen de sesión.** Duración total, volumen efectivo (kg totales), RPE de sesión (1–10), calorías estimadas (MET por RPE × peso corporal × duración), notas libres y detección de nuevos PRs (`MAX_WEIGHT` y `MAX_ESTIMATED_1RM`).
- **P0 · Edición y borrado de sesiones pasadas.** Permitir corregir series/notas o eliminar una sesión cerrada, recalculando automáticamente los PRs de los ejercicios afectados (tanto en SQLite local como al sincronizar en servidor).
- **Ideas tentativas:** Calculadora visual de discos en barra, superseries encadenadas automáticas, RPE por serie individual.

### Módulo 5. Actividad Diaria y Módulo de Cardio — P0 / P1

Seguimiento de pasos diarios y sesiones de las 5 disciplinas de cardio.

> **Nota técnica:** Health Connect (pasos) y GPS en segundo plano (`expo-location` + `expo-task-manager`) no operan completos en Expo Go; deben probarse desde el primer día del módulo con un Development Build / `.apk` de EAS Build en dispositivo Android físico.

- **P0 · Carga manual de cardio.** Registro de Caminata, Trote, Sprint, Ciclismo y Natación con duración, distancia (opcional según disciplina), notas, RPE (1–10) y cálculo automático de ritmo/velocidad + calorías estimadas (METs + perfil biométrico). Permite editar y eliminar sesiones registradas.
- **P0 · Modo cardio en vivo (cronómetro + distancia GPS).** Iniciar, pausar, reanudar y finalizar sesión con cronómetro real; rastreo GPS en segundo plano con `expo-location` + `expo-task-manager` para disciplinas al aire libre, con recuperación ante cierre de app.
- **P0 · Contador de pasos diario.** Lectura vía Health Connect (Android), barra de progreso contra meta diaria, estimación de distancia y calorías, e historial día/semana/mes.
- **P1 · Soporte para Sprints / Intervalos.** Registro estructurado de bloques esfuerzo/pausa (ej. 8 × 100 m con 60 s descanso).
- **Ideas tentativas:** Mapa de ruta dibujado en pantalla con segmentos por km, integración con Garmin/Strava/Apple Watch.

### Módulo 6. Dashboard, Historial y Progreso — P0 / P1

Visibilidad clara del día a día y evolución a lo largo del tiempo.

- **P0 · Pantalla de inicio (Hoy).** Pasos del día, acceso directo al próximo día de la rutina activa, **racha de días activos** (cuenta un día como activo si registró al menos 1 entrenamiento de gym/cardio **o** alcanzó su meta diaria de pasos) y resumen de la semana actual.
- **P0 · Calendario e historial de sesiones.** Vista semanal/mensual combinando musculación y cardio con acceso al detalle, edición y borrado de cada sesión.
- **P1 · Evolución y PRs por ejercicio.** Gráfico/listado de peso máximo y 1RM estimado por ejercicio, volumen semanal total y distancia/tiempo acumulado por disciplina de cardio.
- **Ideas tentativas:** Exportación CSV/PDF, comparativas mensuales con IA, badges/gamificación social.

---

## 5. Backlog de cambios de esquema (PostgreSQL + SQLite)

Cada fila corresponde a una migración (se diseña, audita y crea **recién al arrancar el módulo** que la necesita, no todas juntas):

| #   | Cambio / Tablas                                                                     | Tipo         | Alcance          | Módulo   | Prioridad |
| :-- | :---------------------------------------------------------------------------------- | :----------- | :--------------- | :------- | :-------- |
| 1   | `users`, `refresh_tokens`, `user_profiles`, `body_weight_logs`, `user_preferences`  | Nueva        | Por usuario      | Módulo 1 | P0        |
| 2   | `exercises` (catálogo global + custom con `user_id` nullable)                       | Nueva + Seed | Global + Usuario | Módulo 2 | P0        |
| 3   | `routines`, `routine_days`, `routine_day_exercises` (con flag `is_template`)        | Nueva + Seed | Global + Usuario | Módulo 3 | P0        |
| 4   | `workout_sessions`, `workout_session_exercises`, `workout_sets`, `personal_records` | Nueva        | Por usuario      | Módulo 4 | P0        |
| 5   | `cardio_sessions`, `cardio_intervals`, `daily_step_logs`                            | Nueva        | Por usuario      | Módulo 5 | P0        |

---

## 6. Fuera de alcance v1 (fases futuras)

- Recuperación de contraseña por email transaccional (evaluar Resend al abrir a usuarios externos).
- Nutrición (registro de comidas, macros y balance calórico diario).
- Seguimiento de sueño y recuperación.
- Red social, rankings o seguimiento entre amigos.
- Publicación en Google Play Store / App Store (v1 distribuye `.apk` vía EAS Build).

---

## 7. Orden de construcción en fases

1. **Fase 1 — Auth, Perfil Biométrico y Fórmulas Base (Módulo 1 + `@forja/domain`):**
   - Desbloquea identidad, tokens en `SecureStore` y cálculos metabólicos.
   - _En paralelo:_ fórmulas de calorías/PRs en `@forja/domain` + endpoints de Auth/Perfil en `apps/api`.
2. **Fase 2 — Motor Offline-First, Biblioteca de Ejercicios y Rutinas (Módulos 0, 2 y 3):**
   - Desbloquea SQLite local, seed del catálogo y creación/selección de rutina activa.
3. **Fase 3 — Modo Gym en Vivo (Módulo 4) — Primer recorrido completo:**
   - **Hito verificable #1 (Alpha Gym):** instalar `.apk` vía EAS preview, iniciar sesión, armar una rutina, activar modo avión, completar un entrenamiento entero con timer de descanso (verificando recuperación tras matar la app) y confirmar que al volver internet la sesión y los PRs aparecen en PostgreSQL y se recalculan al editar/borrar.
4. **Fase 4 — Cardio y Pasos Diarios (Módulo 5):**
   - Carga manual + cardio en vivo con GPS (Development Build / `.apk`) + Health Connect pasos + sprints/intervalos.
5. **Fase 5 — Dashboard, Historial y Evolución (Módulo 6) + P1 pendientes:**
   - **Hito verificable #2 (Release v1):** recorrido completo de la Definición de "terminado" verificado de punta a punta en dispositivo Android físico con `.apk` de EAS Build.

---

## 8. Decisiones

### Decisiones tomadas

| Decisión                                      | Resumen                                                                          | Referencia                                                                     |
| :-------------------------------------------- | :------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Monorepo Turborepo + pnpm                     | Un repo para `api`, `mobile` y `domain` con cambios atómicos                     | [ADR-0001](./decisions/0001-monorepo-turborepo-pnpm.md)                        |
| Drizzle ORM en Backend y Mobile               | Unifica ORM entre PostgreSQL y Expo SQLite con migraciones SQL puras             | [ADR-0002](./decisions/0002-drizzle-orm-backend-y-mobile.md)                   |
| PostgreSQL puro sin SDK de Supabase           | Docker local + Supabase solo vía `DATABASE_URL` para evitar lock-in              | [ADR-0003](./decisions/0003-postgres-puro-sin-vendor-lockin.md)                |
| Auth propio JWT + Argon2                      | Access corto + refresh rotativo en DB, sin servicios externos                    | [ADR-0004](./decisions/0004-auth-propio-jwt-argon2.md)                         |
| Offline-First con Expo SQLite                 | Escrituras locales inmediatas + sync idempotente                                 | [ADR-0005](./decisions/0005-offline-first-expo-sqlite-sync.md)                 |
| Dominio compartido con Zod                    | Fuente única de contratos y fórmulas en `@forja/domain`                          | [ADR-0006](./decisions/0006-dominio-compartido-zod.md)                         |
| Monolito Modular por módulo                   | `apps/api/src/modules/<modulo>/{domain,application,infrastructure,presentation}` | [ADR-0007](./decisions/0007-monolito-modular-clean-architecture-por-modulo.md) |
| Contratos entre módulos                       | Comunicación cross-módulo solo vía `common/contracts/` + `useExisting`           | [ADR-0008](./decisions/0008-contratos-entre-modulos.md)                        |
| Excepciones de dominio                        | `DomainError` + `DomainExceptionFilter` global, cero HTTP en `application`       | [ADR-0009](./decisions/0009-excepciones-de-dominio-y-filter-global.md)         |
| Eventos por puerto + UoW                      | `IUnitOfWork` con `AsyncLocalStorage` reteniendo eventos hasta commit            | [ADR-0010](./decisions/0010-eventos-por-puerto-propio-y-unidad-de-trabajo.md)  |
| Tests en `tests/` por capa                    | Vitest único en raíz con mocks planos, fuera de `src/`                           | [ADR-0011](./decisions/0011-tests-fuera-del-codigo-fuente.md)                  |
| Arquitectura mobile `app → features → shared` | Capas estrictas con ESLint en `error` y separación `Screen / Controller / data`  | [ADR-0012](./decisions/0012-arquitectura-mobile-app-features-shared.md)        |
| Recuperación de contraseña fuera de v1        | Sin proveedor de email transaccional en v1; diferido a post-v1                   | Este documento (§4 y §6)                                                       |
| Calorías musculación por RPE                  | MET según RPE de sesión (3.5 / 5.0 / 6.0) × peso corporal × duración             | Este documento (§3)                                                            |
| Racha ("día activo")                          | ≥ 1 entrenamiento (gym o cardio) O cumplir meta diaria de pasos                  | Este documento (§4, Módulo 6)                                                  |
| Ciclo de vida de sesiones                     | Recuperación tras cierre de app + edición/borrado con recálculo de PRs           | Este documento (§4, Módulo 4)                                                  |

### Decisiones pendientes (cerrar antes de iniciar el módulo bloqueado)

- [ ] **Hosting productivo de `apps/api`** (Fly.io / Railway / Render / VPS propio) — _Bloquea:_ distribución del primer `.apk` de pruebas a amigos en Fase 3 (no bloquea desarrollo local ni Fases 1–2).

# Forja — Modo de trabajar

**Forja** es una aplicación móvil offline-first de seguimiento diario de actividad física, cardio y entrenamiento de musculación, organizada como monorepo con backend NestJS (**Monolito Modular** con Clean Architecture por módulo), app React Native (Expo) y paquete de dominio compartido.

Documentos relacionados (leelos antes de tocar cada área):

- `docs/README.md` — índice y orden de lectura.
- `docs/alcance.md` — plan de alcance v1 (qué entra, qué queda afuera, prioridades y decisiones pendientes).
- `docs/architecture.md` — visión global del sistema y estrategia offline-first.
- `docs/domain-architecture.md` — leelo antes de tocar `packages/domain/`.
- `docs/api-architecture.md` — leelo antes de tocar `apps/api/` (monolito modular, contratos, excepciones, UoW y receta).
- `docs/mobile-architecture.md` — leelo antes de tocar `apps/mobile/`.
- `docs/migraciones.md` — leelo antes de cambiar tablas en PostgreSQL o SQLite.
- `docs/git-workflow.md` — ramas, commits y PRs.
- `docs/status.md` — qué está hecho, cómo se verificó y qué falta.

## Stack

| Área               | Tecnología                                                                   |
| :----------------- | :--------------------------------------------------------------------------- |
| Monorepo           | pnpm workspaces (`pnpm@9.15.0`) + Turborepo + Node 22                        |
| Dominio compartido | TypeScript puro + Zod (`@forja/domain`)                                      |
| Backend (API)      | NestJS 11 (Monolito Modular) + Drizzle ORM + PostgreSQL (`@forja/api`)       |
| Base de datos      | PostgreSQL 16 local (Docker Compose); Supabase vía `DATABASE_URL` en prod    |
| Autenticación      | Auth propio: JWT (access corto + refresh rotativo en DB) + Argon2            |
| App Mobile         | React Native + Expo + Expo Router + NativeWind (`@forja/mobile`)             |
| Persistencia local | Expo SQLite + Drizzle ORM (offline-first)                                    |
| Estado y seguridad | Zustand + TanStack Query + Expo Secure Store                                 |
| Testing            | Vitest centralizado en `tests/` por capa (mocks planos, sin `TestingModule`) |

## Comandos

```bash
pnpm install                  # Instala dependencias del monorepo
./scripts/db.sh setup         # Levanta Postgres local, corre migraciones y genera db/schema.generated.sql
pnpm run lint                 # ESLint + boundaries del monolito modular — criterio: 0 errores y 0 warnings
pnpm run format:check         # Prettier — criterio: 0 archivos sin formatear
pnpm run typecheck            # TypeScript en todos los paquetes — criterio: 0 errores
pnpm run build                # Build completo vía Turborepo — criterio: exit code 0
pnpm run test                 # Vitest sobre tests/ — criterio: 100% verdes
pnpm run dev:api              # Levanta apps/api en modo watch
pnpm run dev:mobile           # Levanta Expo dev server
```

## Estructura

```text
forja/
├── apps/api/          # NestJS Monolito Modular (modules/<mod>/{domain,application,infrastructure,presentation}, common/, database/)
├── apps/mobile/       # App Expo (src/app/ Thin Shell → src/features/ → src/shared/) + Drizzle SQLite
├── packages/domain/   # @forja/domain: contratos Zod, enums y fórmulas puras
├── tests/             # Tests fuera del código fuente, por capa (domain, application, infrastructure, integration, mobile)
├── db/                # Roles de inicio de Postgres y snapshot schema.generated.sql
├── scripts/db.sh      # Único punto de entrada para operar PostgreSQL y migraciones
├── docs/              # Alcance, arquitectura, recetas, status y ADRs (decisions/)
├── .claude/skills/    # Skills del proyecto cargadas a demanda
└── .github/workflows/ # CI automático
```

## Reglas que no se negocian

1. **Nunca importar SDKs de Supabase (`@supabase/*`) ni acoplarse a sus servicios.** Conectamos a PostgreSQL únicamente por Connection String estándar (`DATABASE_URL`). _Si se rompe:_ introducimos vendor lock-in y rompemos la portabilidad local/producción (ESLint lo bloquea).
2. **Nunca duplicar contratos, enums ni fórmulas de cálculo en `apps/api` o `apps/mobile`.** Toda regla pura (calorías, 1RM, volumen efectivo, conversiones `kg/lb` y `km/mi`) y todo DTO Zod viven en `packages/domain`. _Si se rompe:_ el modo offline en el teléfono calculará métricas distintas a las del servidor.
3. **Clean Architecture por módulo en `apps/api` y dirección única `app → features → shared` en `apps/mobile`.** En `apps/api`: `modules/<modulo>/{domain,application,infrastructure,presentation}`, `domain` puro, `application` sin Drizzle/`EventEmitter2`/HTTP y cero imports cruzados entre módulos (usar `common/contracts/` + `useExisting`). En `apps/mobile`: `shared/` no importa `features/` ni `app/`, `features/` no importa `app/`, un feature solo importa otro por su `index.ts`, y `components/` nunca toca `data/`, `shared/db/`, `shared/api/` ni `shared/storage/`. _Si se rompe:_ aparecen imports circulares, UI acoplada a SQLite/HTTP y tests rotos (ESLint lo bloquea en `error`).
4. **Excepciones de dominio en `application`, nunca excepciones HTTP de NestJS, y siempre registradas en `DOMAIN_ERROR_HTTP_MAP`.** _Si se rompe:_ una excepción no mapeada compila y responde `422 Unprocessable Entity` en silencio en lugar del status correcto (`404`, `409`, `403`, etc.).
5. **Operaciones multi-paso siempre con `IUnitOfWork` (`UNIT_OF_WORK`), nunca abriendo `db.transaction()` a mano en use cases.** _Si se rompe:_ los repositorios internos quedan fuera de la transacción y los eventos de dominio salen aunque ocurra un rollback.
6. **Nunca editar una migración SQL ya aplicada ni improvisar SQL manual en la base.** Todo cambio de esquema genera una nueva migración vía `./scripts/db.sh new <nombre>` (PG) o `pnpm --filter @forja/mobile db:generate` (SQLite). _Si se rompe:_ los entornos quedan desincronizados y producción falla al desplegar.
7. **La API en runtime usa un rol sin privilegios de dueño (`DATABASE_URL` = `forja_app`); las migraciones usan `DATABASE_MIGRATION_URL`.** _Si se rompe:_ un bug en runtime podría alterar el esquema o permisos en silencio.
8. **Nunca almacenar tokens JWT en `AsyncStorage` ni en SQLite sin encriptar.** Los tokens viven exclusivamente en `expo-secure-store`. _Si se rompe:_ credenciales expuestas en texto plano en el dispositivo.
9. **Nunca commitear secretos ni archivos `.env` reales.** Usar `.env.example` con placeholders. _Si se rompe:_ filtración permanente de credenciales en el historial de Git.
10. **Las series de `CALENTAMIENTO` nunca suman al volumen efectivo ni disparan PRs.** _Si se rompe:_ se contaminan las estadísticas de sobrecarga progresiva del usuario en silencio.

## Convenciones de código

- Escribir código, identificadores y nombres de archivos en inglés (`kebab-case` para archivos, `PascalCase` para clases/componentes/tipos, `camelCase` para variables/funciones). Los textos de dominio/UI y la documentación van en español.
- Los comentarios explican **por qué** (restricción, alternativa descartada o qué se rompe si se simplifica), nunca **qué** hace el código.
- Entidades de dominio en `apps/api`: atributos `public readonly` por parámetro posicional en el constructor (nunca wrapper `constructor(private readonly data: PlainRow) {}` con getters), mapeadas campo por campo en `<modulo>.mapper.ts`.
- En `apps/mobile`, cada feature en `src/features/<nombre>/` se parte en `components/` (`<Nombre>Screen`), `hooks/` (`use<Nombre>Controller`), `store/` (si hay estado en vivo), `data/` (`*.local.ts` y `*.remote.ts`) y expone su única superficie pública vía `index.ts`.
- Tests fuera del código fuente en `tests/` por capa (`domain/`, `application/`, `infrastructure/`, `integration/`, `mobile/`), con mocks planos sin `Test.createTestingModule`.

## Flujo de trabajo

- Ramas cortas desde `main`: `<tipo>/<descripcion-corta>` (`feat/`, `fix/`, `docs/`, `refactor/`, `chore/`).
- Commits atómicos con Conventional Commits: `<tipo>(<scope>): <descripción>` (ej. `feat(api): add refresh token rotation`).
- Antes de abrir PR: `pnpm run lint`, `pnpm run format:check`, `pnpm run typecheck`, `pnpm run build`, `pnpm run test` y prueba real del comportamiento.
- Si una decisión afecta la arquitectura o es difícil de revertir, crear un ADR en `docs/decisions/`.

## Para agentes

- Antes de implementar, leer `docs/<area>-architecture.md` y seguir la **Receta** de esa área.
- Verificar si ya existe un contrato en `packages/domain` o en `apps/api/src/common/contracts/` antes de crear algo nuevo.
- Tests obligatorios en `tests/`: use cases en `tests/application/<nombre>.spec.ts` (happy path, cada excepción de dominio y autorización), entidades/fórmulas en `tests/domain/`, lógica móvil en `tests/mobile/`.
- **No afirmar que algo funciona sin ejecutarlo:** correr build, tests y una verificación real (endpoint con `curl`, script o pantalla).
- No confiar ciegamente en `docs/status.md`: contrastarlo contra el código real.
- Al terminar una tarea, actualizar `docs/status.md` con qué quedó hecho, cómo se verificó y qué quedó pendiente.

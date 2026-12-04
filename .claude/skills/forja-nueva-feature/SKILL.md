---
name: forja-nueva-feature
description: Usar cuando el usuario pida implementar una nueva funcionalidad, módulo, endpoint, pantalla o regla de negocio en Forja (monorepo con @forja/domain, apps/api Monolito Modular y apps/mobile).
---

# Receta de nueva feature en Forja

Seguí este flujo estricto antes y durante la implementación:

## 1. Preparación (antes de escribir código)

1. Verificar que el ítem exista en `docs/alcance.md` y no dependa de una decisión pendiente sin cerrar.
2. Leer `docs/domain-architecture.md`, `docs/api-architecture.md` y/o `docs/mobile-architecture.md` según las áreas afectadas.
3. Buscar en `packages/domain/src/` y en `apps/api/src/common/contracts/` si ya existen contratos, enums o cálculos reutilizables.

## 2. Orden de implementación

1. **`packages/domain` (`@forja/domain`):** enums, contratos Zod y fórmulas puras + tests en `tests/domain/`.
2. **`apps/api` (Monolito Modular en `src/modules/<modulo>/`):**
   - `domain/`: entidad (`public readonly` posicionales), `*.types.ts`, `*.defaults.ts`, puertos (`*.port.ts`) y excepciones (`*.errors.ts` extendiendo `DomainError`).
   - Persistencia (si cambia el esquema PG): `src/database/schema/<modulo>.schema.ts` + `./scripts/db.sh new <nombre>` + `./scripts/db.sh migrate` + `./scripts/db.sh validate` + `./scripts/db.sh dump`.
   - `application/use-cases/`: 1 archivo = 1 clase con `.execute()`. Usar `IUnitOfWork` (`UNIT_OF_WORK`) para operaciones multi-paso y `common/contracts/` si necesita datos de otro módulo.
   - `infrastructure/`: mapper campo por campo, repositorio Drizzle (`DatabaseService.db`, cero `if` de negocio), adaptadores de eventos (`EventEmitter2` solo acá).
   - `presentation/controllers/`: controller delgado con `ZodValidationPipe` y `JwtAuthGuard`.
   - Cableado: `<modulo>.module.ts` (con `useExisting` para contratos expuestos), registrar en `AppModule` y agregar **todas** las excepciones nuevas a `DOMAIN_ERROR_HTTP_MAP`.
   - Tests en `tests/application/<nombre>.spec.ts` (mocks planos sin `TestingModule`) y `tests/domain/`.
3. **`apps/mobile` (`app → features → shared`):**
   - Esquema SQLite local en `src/shared/db/schema.ts` + `pnpm --filter @forja/mobile db:generate` (si persiste offline).
   - Feature autocontenida en `src/features/<modulo>/`: `data/` (`*.local.ts` y `*.remote.ts`), `store/` (si hay estado en vivo), `hooks/use<Modulo>Controller.ts`, `components/<Modulo>Screen.tsx` (sin tocar `data/` ni `shared/db/`) e `index.ts` como única puerta pública.
   - Ruta Thin Shell en `src/app/` importando únicamente desde `@/features/<modulo>`.
   - Tests en `tests/mobile/<nombre>.spec.ts`.

## 3. Verificación obligatoria (evidencia real)

- Correr `pnpm run lint`, `pnpm run format:check`, `pnpm run typecheck`, `pnpm run build` y `pnpm run test`.
- Ejecutar una prueba real (ej. `curl` al endpoint o flujo real en mobile).
- Actualizar `docs/status.md` con lo hecho, cómo se verificó y qué quedó pendiente.

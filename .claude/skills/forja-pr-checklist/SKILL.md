---
name: forja-pr-checklist
description: Usar cuando el usuario pida revisar cambios, auditar un diff o preparar un Pull Request en el repositorio de Forja.
---

# Checklist de revisión y PR en Forja

Al revisar un diff o preparar un PR, verificá cada punto contra el código real (sin asumir):

## Fronteras del Monolito Modular y reglas no negociables

- [ ] Cero imports de `@supabase/*` en todo el repo.
- [ ] Cero duplicación de contratos Zod, enums o fórmulas (viven solo en `@forja/domain`).
- [ ] `apps/api` y `apps/mobile` no se importan entre sí.
- [ ] Clean Architecture por módulo en `apps/api/src/modules/<modulo>/`: `domain` puro (sin NestJS/Drizzle), `application` sin Drizzle/`EventEmitter2`/HTTP, y cero imports cruzados entre módulos (solo vía `common/contracts/` + `useExisting`).
- [ ] Entidades de dominio con propiedades `public readonly` posicionales y mapper campo por campo (sin wrapper `data` + getters).
- [ ] Cada nueva subclase de `DomainError` está registrada explícitamente en `DOMAIN_ERROR_HTTP_MAP`.
- [ ] Operaciones multi-paso usan `IUnitOfWork` (`UNIT_OF_WORK`), nunca `db.transaction()` a mano en use cases.
- [ ] No se editó ninguna migración SQL ya aplicada en `apps/api/drizzle/` ni `apps/mobile/drizzle/`.
- [ ] En `apps/mobile`, dirección única `app → features → shared`: `shared/` no importa `features/` ni `app/`, `app/` solo importa features vía `index.ts`, cero imports internos entre features y `components/` no importa `data/`, `shared/db/`, `shared/api/` ni `shared/storage/`.
- [ ] Tokens JWT solo en `expo-secure-store` (`src/shared/storage/secure-storage.ts`, nunca en AsyncStorage ni SQLite).
- [ ] Series de `CALENTAMIENTO` excluidas de volumen efectivo y PRs.
- [ ] Ningún archivo `.env` ni secreto real en el diff.

## Tests y evidencia real

- [ ] Tests nuevos ubicados en `tests/` por capa (`domain/`, `application/`, `mobile/`) con mocks planos (sin `TestingModule`).
- [ ] `pnpm run lint` pasa con 0 errores y 0 warnings.
- [ ] `pnpm run format:check` pasa limpio.
- [ ] `pnpm run typecheck` pasa sin errores.
- [ ] `pnpm run build` pasa sin errores.
- [ ] `pnpm run test` pasa al 100%.
- [ ] Si cambió el esquema PG: `./scripts/db.sh validate` pasa y `db/schema.generated.sql` está actualizado.
- [ ] `docs/status.md` refleja el estado real y cómo se verificó.
- [ ] ADR creado en `docs/decisions/` si hubo decisión difícil de revertir.

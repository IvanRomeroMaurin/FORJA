# Flujo de Git y Pull Requests

## Ramas

- `main` es la rama principal y siempre debe permanecer desplegable (CI en verde).
- Siempre actualizar `main` antes de crear una rama:

```bash
git checkout main
git pull --ff-only
git checkout -b feat/auth-register-login
```

- Nombres de rama: `<tipo>/<descripcion-corta-en-kebab-case>`:
  - `feat/` — funcionalidad nueva
  - `fix/` — corrección de bug
  - `docs/` — cambios solo de documentación
  - `refactor/` — mejora interna sin cambio de comportamiento
  - `chore/` — configuración, dependencias, CI, tooling

## Commits (Conventional Commits)

Commits atómicos y descriptivos:

```text
<tipo>(<scope>): <descripción breve en imperativo>
```

Scopes habituales: `domain`, `api`, `mobile`, `db`, `docs`, `ci`, `repo`.

Ejemplos:

- `feat(domain): add metabolic calorie formulas and unit tests`
- `feat(api): implement jwt refresh token rotation`
- `fix(mobile): exclude warmup sets from live session volume`
- `docs(adr): record decision to use drizzle orm`

## Antes de pushear o abrir un PR

1. Rebase contra `main`: `git pull --rebase origin main`.
2. Correr verificación local completa:
   ```bash
   pnpm run lint
   pnpm run format:check
   pnpm run typecheck
   pnpm run build
   pnpm run test
   ```
3. Si se tocó el esquema de PostgreSQL:
   ```bash
   ./scripts/db.sh validate
   ./scripts/db.sh migrate
   ./scripts/db.sh dump
   ```
4. Verificar el comportamiento con una prueba real (request a la API, flujo en la app o test de integración).
5. Actualizar `docs/status.md` (y agregar ADR en `docs/decisions/` si hubo una decisión de arquitectura).

## Tamaño de PRs

- Una tarea del alcance = una rama = un PR chico y fácil de revisar.
- Nunca mezclar refactors masivos con features nuevas en el mismo PR.

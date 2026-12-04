# ADR-0012 — Arquitectura de carpetas y fronteras de `apps/mobile` (`app → features → shared`)

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Al arrancar `apps/mobile`, la estructura inicial tenía `src/lib/` suelto y reglas de aislamiento de features escritas solo en prosa. En proyectos React / React Native que crecen con agentes de IA, sin fronteras verificadas por máquina aparecen rápidamente tres problemas:

1. Pantallas enormes dentro de `src/app/` mezclando routing, queries SQLite, llamadas `fetch` y estilos.
2. Features importando archivos internos de otros features, generando ciclos imposibles de refactorizar.
3. Componentes visuales llamando directo a SQLite o a `fetch`, volviéndose imposibles de testear o rediseñar sin romper datos.

## Decisión

Organizar `apps/mobile/src/` en tres capas con dirección única de dependencias, aplicada en `error` desde el día 0 mediante `eslint-plugin-boundaries`:

```text
app  →  features  →  shared
```

- `app/` (Thin Shell): solo rutas y layouts de Expo Router; importa features únicamente vía `@/features/<modulo>` (`index.ts`) y nunca accede a `shared/db/`.
- `features/<modulo>/`: autocontenido con `index.ts` (única API pública), `components/` (pantallas `<Modulo>Screen` y piezas puras), `hooks/` (`use<Modulo>Controller`), `store/` (Zustand en vivo) y `data/` (`<modulo>.local.ts` para SQLite/Drizzle y `<modulo>.remote.ts` para HTTP).
- `shared/`: transversal sin conocimiento de dominio (`ui/`, `api/`, `db/`, `storage/`, `hooks/`, `lib/`).

Los componentes visuales (`features/*/components/**`) tienen prohibido por ESLint importar `data/`, `shared/db/`, `shared/api/`, `shared/storage/`, `drizzle-orm`, `expo-sqlite` o `expo-secure-store`.

## Alternativas descartadas

- **Organizar por tipo técnico en la raíz (`src/screens/`, `src/components/`, `src/services/`, `src/hooks/`):** separa archivos que cambian juntos y no permite verificar fronteras entre dominios de negocio.
- **Replicar las 4 capas completas de Clean Architecture de `apps/api` dentro de mobile (`domain/application/infrastructure/presentation`):** sobreingeniería en cliente React Native, dado que el dominio puro ya está centralizado en `@forja/domain` y la lógica de autoridad vive en `apps/api`.
- **Dejar las reglas de frontera solo documentadas en prosa o en `warn`:** la experiencia en proyectos previos demostró que las reglas no verificadas por máquina se degradan silenciosamente en sesiones largas con IA.

## Consecuencias

- **Positivas:** cada pieza tiene un lugar único verificable por ESLint al instante; la UI queda desacoplada de SQLite/HTTP; los controllers y la capa `data/` se testean en `tests/mobile/` sin levantar React Native.
- **Costos / compromisos:** requiere crear archivos separados (`Screen`, `useXController`, `data/`, `index.ts`) incluso para pantallas chicas.
- **Qué se rompe si se revierte:** vuelven a mezclarse queries SQLite, `fetch` y componentes visuales dentro de las rutas de `src/app/`, degradando el mantenimiento del modo offline-first.

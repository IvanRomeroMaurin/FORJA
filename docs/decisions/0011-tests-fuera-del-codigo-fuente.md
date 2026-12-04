# ADR-0011 — Tests centralizados en `tests/` por capa (no co-localizados)

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Con Clean Architecture por módulo, cada carpeta de `apps/api/src/modules/<modulo>/` ya tiene cuatro subcapas. Intercalar archivos `*.spec.ts` dentro de `src/` duplica el ruido visual y dificulta auditar la cobertura por capa. Además, el monorepo comparte Vitest para dominio, backend y mobile.

## Decisión

Todos los tests viven fuera del código fuente en `tests/` en la raíz del repositorio, organizados por capa (`tests/domain/`, `tests/application/`, `tests/infrastructure/`, `tests/integration/`, `tests/mobile/`), ejecutados con un único `vitest.config.ts` en la raíz (`pnpm run test`). Los use cases se testean con mocks planos sin `Test.createTestingModule`, usando alias `@/`, `@forja/domain` y `@mobile`, y naming sin sufijo de tipo (`check-health.use-case.ts` → `tests/application/check-health.spec.ts`).

## Alternativas descartadas

- **Specs co-localizados dentro de `src/`:** llena de ruido carpetas con múltiples capas y fragmenta la ejecución entre workspaces.
- **Jest en `apps/api` + Vitest en `@forja/domain`:** mantiene dos runners distintos para el mismo monorepo TypeScript.
- **Espejar módulos (`tests/modules/<modulo>/`):** la regla de testing es por capa (dominio vs aplicación vs integración), por lo que organizar por capa alinea el árbol con el criterio de cobertura.

## Consecuencias

- **Positivas:** árboles `src/` limpios, un solo runner rápido para todo el monorepo y cobertura auditable por capa de un vistazo.
- **Costos / compromisos:** el test vive separado del archivo fuente; al renombrar un use case hay que recordar renombrar su spec.
- **Qué se rompe si se revierte:** conviven dos convenciones de ubicación de tests si no se mantiene disciplina en los PRs.

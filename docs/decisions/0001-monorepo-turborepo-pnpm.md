# ADR-0001 — Monorepo con pnpm workspaces y Turborepo

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Forja requiere sincronía total entre la API (`apps/api`), la app móvil (`apps/mobile`) y un núcleo compartido de contratos Zod y fórmulas puras (`packages/domain`). Un cambio de esquema o de fórmula debe reflejarse de forma atómica en backend y mobile para evitar divergencias en modo offline.

## Decisión

Estructurar el proyecto como un monorepo único gestionado con `pnpm workspaces` (`node-linker=hoisted` para compatibilidad con Metro/Expo) y orquestado con Turborepo (`turbo.json`).

## Alternativas descartadas

- **Multirepo (repos separados para API, Mobile y paquete compartido):** obliga a publicar versiones npm privadas para cada cambio de contrato, rompe commits atómicos e impide que agentes de IA y desarrolladores verifiquen ambos extremos en una sola sesión.
- **Nx:** mayor complejidad de configuración y plugins para un proyecto chico de 2 apps y 1 paquete compartido.
- **npm workspaces sin orquestador:** no ofrece caché incremental ni grafo de dependencias (`dependsOn: ["^build"]`).

## Consecuencias

- **Positivas:** cambios de contrato atómicos en un solo PR, una sola configuración de ESLint/CI y verificación automática de fronteras entre apps.
- **Costos / compromisos:** requiere `node-linker=hoisted` en `.npmrc` y `watchFolders` en `metro.config.js` para que React Native/Metro resuelva paquetes del workspace.
- **Qué se rompe si se revierte:** se pierde la compilación conjunta de `@forja/domain` con `apps/api` y `apps/mobile` en cada PR.

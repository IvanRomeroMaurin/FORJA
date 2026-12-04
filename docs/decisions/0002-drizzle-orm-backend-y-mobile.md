# ADR-0002 — Drizzle ORM unificado para Backend (PostgreSQL) y Mobile (Expo SQLite)

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

La app móvil utiliza Expo SQLite con Drizzle ORM para persistencia local offline-first. En el backend (NestJS + PostgreSQL) debíamos elegir entre Prisma ORM y Drizzle ORM.

## Decisión

Adoptar **Drizzle ORM** y **Drizzle Kit** tanto en `apps/api` (dialecto `postgresql` con `node-postgres`) como en `apps/mobile` (dialecto `sqlite`, driver `expo`).

## Alternativas descartadas

- **Prisma ORM en backend + Drizzle en mobile:** introduce dos lenguajes de definición de esquemas (`schema.prisma` vs TypeScript), dos CLI de migraciones y un binario de query engine adicional en el backend, duplicando la carga cognitiva para el equipo y los agentes de IA.
- **TypeORM:** historial de problemas con tipado estricto en relaciones complejas y acoplamiento fuerte con decoradores que dificulta mantener el dominio limpio.

## Consecuencias

- **Positivas:** una sola sintaxis TypeScript-first para definir tablas y queries en todo el monorepo, migraciones SQL planas auditables y cero binarios nativos extra en NestJS.
- **Costos / compromisos:** los esquemas y queries son más cercanos a SQL (requiere definir relaciones e índices explícitamente).
- **Qué se rompe si se revierte:** obliga a reescribir todos los repositorios de `apps/api/src/infrastructure/persistence/` y el flujo de `./scripts/db.sh`.

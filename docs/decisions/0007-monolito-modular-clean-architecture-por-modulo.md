# ADR-0007 — Monolito Modular con Clean Architecture por módulo en `apps/api`

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Al estructurar el backend NestJS, una organización por capas globales (`src/domain/`, `src/application/`, `src/infrastructure/`, `src/presentation/`) obliga a saltar entre cuatro carpetas lejanas para leer o modificar una sola feature. Por otro lado, un NestJS plano (un `Service` gordo por módulo) mezcla reglas de negocio con queries y HTTP, dificulta testear sin framework y satura el contexto de sesiones de IA.

## Decisión

`apps/api` se estructura como un **Monolito Modular**: cada dominio de negocio vive autocontenido en `src/modules/<modulo>/` con cuatro capas concéntricas internas (`domain`, `application`, `infrastructure`, `presentation`). Las dependencias apuntan siempre hacia adentro y están verificadas por `eslint-plugin-boundaries`.

## Alternativas descartadas

- **Clean Architecture con capas globales (`src/domain/`, `src/application/`, …):** dispersa cada dominio en cuatro árboles separados y dificulta aislar o borrar un módulo completo.
- **NestJS plano (un `Service` grande por módulo):** concentra demasiadas responsabilidades en un archivo, acopla negocio a Drizzle/HTTP y obliga a usar `Test.createTestingModule`.
- **Microservicios por dominio:** sobreingeniería operativa (red, despliegues y observabilidad distribuida) para el tamaño de Forja.

## Consecuencias

- **Positivas:** cada dominio se entiende leyendo un solo directorio; cada pieza tiene un lugar único predecible; los use cases son clases chicas testeables sin NestJS ni base de datos.
- **Costos / compromisos:** mayor cantidad de archivos por feature (entidades, puertos, mappers, use cases individuales).
- **Qué se rompe si se revierte:** vuelve el acoplamiento entre reglas de negocio, queries Drizzle y HTTP, y se pierde la receta uniforme entre módulos.

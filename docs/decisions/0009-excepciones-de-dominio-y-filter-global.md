# ADR-0009 — Excepciones de dominio con filter global, nada de HTTP en `application`

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Lanzar excepciones HTTP de NestJS (`NotFoundException`, `ConflictException`) desde `application` acopla los casos de uso a HTTP y dispersa los códigos de estado por toda la aplicación. Por otro lado, devolver `Result<T, Error>` obliga a propagar y chequear manualmente el error en cada nivel de orquestación dentro de una transacción de `IUnitOfWork`.

## Decisión

Cada módulo define sus excepciones de negocio en `domain/exceptions/<modulo>.errors.ts` extendiendo `DomainError` (`src/common/filters/domain-exception.filter.ts`). Los use cases lanzan únicamente excepciones de dominio. `DomainExceptionFilter`, registrado globalmente en `main.ts`, las traduce al código HTTP definido en `DOMAIN_ERROR_HTTP_MAP`.

## Alternativas descartadas

- **Lanzar excepciones de `@nestjs/common` en use cases:** acopla `application` a HTTP y dificulta testear use cases como clases TypeScript puras.
- **Patrón `Result<T, E>` en use cases:** exige propagación manual en cada paso dentro de `IUnitOfWork.execute()`; un error no chequeado puede confirmar una transacción a medias, mientras que una excepción garantiza rollback automático.
- **Un filter por módulo:** fragmenta el mapeo de códigos HTTP en múltiples archivos.

## Consecuencias

- **Positivas:** rollback automático en `IUnitOfWork`, tests limpios (`rejects.toThrow(XxxError)`) sin `TestingModule`, y un único mapa legible de errores → HTTP.
- **Costos / compromisos:** falla silenciosa si se olvida agregar una excepción nueva a `DOMAIN_ERROR_HTTP_MAP` (cae al default `422 Unprocessable Entity`). Por eso es regla explícita en `AGENTS.md` y en el checklist de PR.
- **Qué se rompe si se revierte:** `application` vuelve a acoplarse a HTTP o se pierde el rollback automático en orquestaciones multi-paso.

# ADR-0010 — Eventos de dominio por puerto propio y Unidad de Trabajo (`IUnitOfWork`)

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Varias operaciones de Forja involucran múltiples escrituras atómicas (por ejemplo, cerrar una sesión de entrenamiento guardando series y actualizando récords personales, o rotar refresh tokens) y disparan side-effects (estadísticas, emails). Abrir `db.transaction()` directo en use cases acopla `application` a Drizzle, deja repositorios internos fuera de la transacción y permite que salgan eventos de cambios que luego hacen rollback.

## Decisión

1. Las operaciones multi-paso usan el contrato `IUnitOfWork` (`src/common/contracts/unit-of-work.contract.ts`), implementado en `src/database/drizzle-unit-of-work.ts` con `AsyncLocalStorage` (`transaccionEnCurso`). `DatabaseService.db` deriva automáticamente a la transacción activa.
2. Los side-effects se emiten mediante puertos tipados por módulo (`domain/ports/<modulo>-event-publisher.port.ts`) con adaptadores en `infrastructure/adapters/` que encapsulan `EventEmitter2`.
3. `DrizzleUnitOfWork` retiene todos los eventos emitidos dentro de `execute()` y los despacha recién después de confirmar la transacción.

## Alternativas descartadas

- **Pasar `tx?` como parámetro a todos los repositorios y use cases:** contamina todas las firmas y un olvido silencioso deja escrituras fuera de la transacción.
- **Inyectar `EventEmitter2` directo en use cases:** acopla `application` a NestJS y convierte nombres de eventos en strings frágiles (ESLint lo bloquea).
- **Outbox transaccional en tabla dedicada desde el día 0:** mayor complejidad operativa; diferido para v1.

> **Criterio de disparo para reabrir Outbox:** si incorporamos integraciones externas críticas donde perder un evento entre commit y `emit` genere pérdida irrecuperable (ej. facturación o webhooks críticos).

## Consecuencias

- **Positivas:** atomicidad transparente sin contaminar repositorios, eventos consistentes con el commit y tests unitarios triviales.
- **Costos / compromisos:** `DatabaseService.db` depende de `AsyncLocalStorage` (magia a distancia que debe protegerse con documentación y tests).
- **Qué se rompe si se revierte:** escrituras multi-paso pueden quedar a medias ante fallos y los listeners reciben eventos de transacciones revertidas.

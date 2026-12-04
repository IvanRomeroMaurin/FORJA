# ADR-0008 — Comunicación entre módulos solo por contratos en `common/contracts/`

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

En un monolito modular, un use case de un módulo eventualmente necesita consultar un dato de otro módulo (por ejemplo, `workouts` consultando metadatos de `exercises` o `routines`). Importar directamente clases internas de otro módulo (`../../../exercises/...`) o hacer `JOIN` arbitrarios sobre tablas ajenas genera acoplamiento oculto e imports circulares en NestJS.

## Decisión

Ningún use case importa archivos de otro módulo. La comunicación entre módulos se hace exclusivamente mediante contratos mínimos (interfaz + token `Symbol`) en `apps/api/src/common/contracts/<algo>.contract.ts`, implementados por el use case del módulo dueño y expuestos en su `.module.ts` con `useExisting`. ESLint (`eslint-plugin-boundaries`) bloquea imports cruzados entre módulos en `domain` y `application`.

## Alternativas descartadas

- **Importar use cases o repositorios de otro módulo directamente:** crea dependencias circulares y rompe la encapsulación interna del módulo dueño.
- **Un módulo `shared` con use cases compartidos:** termina convirtiéndose en un basurero acoplado a todos los módulos del sistema.
- **Clases adaptadoras dedicadas por cada contrato:** duplica código de delegación cuando `useExisting` resuelve el binding en una línea con la misma instancia.

## Consecuencias

- **Positivas:** grafo de dependencias acíclico, superficie de acoplamiento mínima y explícita, y mocks triviales en tests unitarios.
- **Costos / compromisos:** un archivo de contrato por dato cruzado y registrar `useExisting` en el `.module.ts` dueño.
- **Qué se rompe si se revierte:** reaparecen imports circulares en NestJS y cualquier refactor interno de un módulo puede romper otros en silencio.

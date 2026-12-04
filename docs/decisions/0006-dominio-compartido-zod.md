# ADR-0006 — Paquete de dominio compartido (`@forja/domain`) con Zod

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Tanto la app móvil (offline) como el backend necesitan validar exactamente los mismos DTOs y calcular las mismas métricas (calorías, 1RM, volumen efectivo sin series de calentamiento, conversión de unidades). Duplicar estas reglas genera bugs silenciosos donde el celular muestra un número y el servidor guarda otro.

## Decisión

Centralizar en `packages/domain` (`@forja/domain`) todos los schemas Zod, enums, tipos inferidos y fórmulas de negocio en TypeScript puro sin dependencias de frameworks ni ORM. ESLint impide importar NestJS, React Native, Expo o Drizzle dentro de este paquete.

## Alternativas descartadas

- **OpenAPI / generación de código desde NestJS:** resuelve los tipos HTTP, pero no comparte las fórmulas puras (1RM, calorías, volumen) necesarias para el modo offline en el celular.
- **class-validator en NestJS + Zod en mobile:** obliga a mantener dos definiciones de validación separadas por cada DTO.

## Consecuencias

- **Positivas:** fuente única de verdad en tiempo de compilación y ejecución, y tests unitarios centralizados para las reglas críticas del negocio.
- **Costos / compromisos:** `@forja/domain` debe compilarse a CJS + ESM + `.d.ts` (`tsup`) antes de compilar `apps/api` y `apps/mobile` (orquestado automáticamente por Turborepo).
- **Qué se rompe si se revierte:** reaparece el riesgo de desfasaje silencioso de contratos y métricas entre offline y servidor.

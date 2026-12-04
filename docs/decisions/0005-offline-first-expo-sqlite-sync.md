# ADR-0005 — Estrategia Offline-First con Expo SQLite y sincronización idempotente

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Los usuarios registran series de musculación y cardio en gimnasios (muchas veces en subsuelos sin señal) o al aire libre. Si la app dependiera de llamadas HTTP para guardar cada serie o consultar la rutina, se volvería inutilizable durante el entrenamiento.

## Decisión

Persistir el estado operativo completo en **Expo SQLite + Drizzle ORM** en el dispositivo, usar **Zustand** para el estado efímero de sesión en vivo (cronómetro y descanso), generar IDs (UUID) en el cliente y sincronizar en segundo plano contra `apps/api` mediante endpoints idempotentes administrados con **TanStack Query**.

## Alternativas descartadas

- **Online-first con caché de TanStack Query:** falla al iniciar entrenamientos o crear ejercicios/series sin red y corre riesgo de pérdida de datos si el SO mata la app en segundo plano.
- **AsyncStorage / MMKV para todo el dataset:** carece de consultas relacionales, índices y agregaciones necesarias para el historial, filtros de ejercicios y referencia histórica por ejercicio.

## Consecuencias

- **Positivas:** respuesta instantánea (<16 ms) durante el entrenamiento, cero pérdida de series sin señal y experiencia consistente offline/online.
- **Costos / compromisos:** exige mantener dos esquemas (PostgreSQL y SQLite) y diseñar endpoints de sincronización idempotentes.
- **Qué se rompe si se revierte:** el requerimiento no funcional principal (Modo Gym sin internet) deja de cumplirse.

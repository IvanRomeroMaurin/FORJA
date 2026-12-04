# ADR-0003 — PostgreSQL puro vía Connection String sin SDK de Supabase

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

En producción se utilizará PostgreSQL alojado en Supabase, pero un requerimiento central de arquitectura es evitar _vendor lock-in_ y garantizar un entorno de desarrollo local 100% reproducible sin depender de internet ni de la nube de Supabase.

## Decisión

Conectar `apps/api` a PostgreSQL exclusivamente mediante el driver estándar `pg` y `DATABASE_URL`. En desarrollo local se levanta PostgreSQL 16 en Docker Compose con roles separados (`forja_admin` para migraciones, `forja_app` sin privilegios DDL para runtime); en staging/producción simplemente se cambia la cadena de conexión hacia Supabase.

## Alternativas descartadas

- **Usar `@supabase/supabase-js` y Supabase Auth/PostgREST:** acopla la API y el cliente móvil a APIs propietarias, complica Clean Architecture y hace costoso migrar a RDS, Neon o un VPS propio.
- **Desarrollar directo contra una instancia remota de Supabase:** rompe el desarrollo offline, expone datos compartidos a pruebas destructivas y ralentiza los tests de integración.

## Consecuencias

- **Positivas:** portabilidad total a cualquier proveedor PostgreSQL, tests locales rápidos y reproducibles, y separación de privilegios desde el día 0.
- **Costos / compromisos:** requiere Docker en la máquina de desarrollo y mantener nuestra propia autenticación (ver ADR-0004).
- **Qué se rompe si se revierte:** cambiar de proveedor de base de datos dejaría de ser un cambio de variable de entorno.

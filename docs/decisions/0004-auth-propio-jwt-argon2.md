# ADR-0004 — Autenticación propia con JWT (refresh rotativo) y Argon2

- **Estado:** Aceptada
- **Fecha:** 2026-12-04

## Contexto

Forja necesita registro, inicio de sesión, cierre de sesión y recuperación de contraseña sin depender de proveedores de identidad externos (Supabase Auth, Auth0, Firebase Auth), manteniendo soporte limpio para sesiones móviles prolongadas en uso offline.

## Decisión

Implementar autenticación propia en `apps/api` usando `argon2id` para hash de contraseñas, JWT de acceso de vida corta (15 min) y refresh tokens de vida larga (30 días) almacenados hasheados en PostgreSQL con rotación en cada refresco y revocación por familia ante reuso. En `apps/mobile` los tokens se guardan exclusivamente en `expo-secure-store`.

## Alternativas descartadas

- **Supabase Auth / Clerk / Auth0:** introduce dependencia externa y límites de tier gratuito o vendor lock-in.
- **JWT de larga duración sin refresh token:** imposibilita revocar sesiones robadas o cerradas remotamente.
- **Sesiones solo por cookie en servidor:** menos ergonómico en clientes móviles nativos offline-first.

## Consecuencias

- **Positivas:** control total del ciclo de vida de sesión, compatibilidad directa con PostgreSQL estándar y revocación real de dispositivos.
- **Costos / compromisos:** somos responsables de la seguridad de endpoints de auth, rate limiting, expiraciones y envío de emails de recuperación.
- **Qué se rompe si se revierte:** requiere migrar cuentas de usuarios existentes y sus hashes de contraseña.

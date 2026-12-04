# Arquitectura de Forja

## 1. Problema central que define el diseño

**Forja** se usa dentro de gimnasios, parques y piletas donde la conectividad es intermitente o inexistente. Eso impone tres restricciones arquitectónicas de primer orden:

1. **Offline-First real:** consultar rutinas, correr cronómetros, registrar series y ver métricas calculadas debe funcionar al 100% sin red, sincronizando al recuperar conexión.
2. **Consistencia de reglas entre cliente y servidor:** calorías, 1RM, volumen efectivo y validaciones no pueden dar un número en el celular sin conexión y otro distinto en la API.
3. **Independencia de proveedores (cero vendor lock-in):** la base es PostgreSQL estándar (local en Docker, Supabase solo como host vía `DATABASE_URL`) y la autenticación es propia (JWT + Argon2).

---

## 2. Topología del Monorepo

```mermaid
flowchart LR
    subgraph Mobile["apps/mobile (@forja/mobile)"]
        UI["Expo Router (Thin Shell) + Features"]
        Zustand["Zustand (estado en vivo)"]
        TQ["TanStack Query (sync)"]
        SQLite["Expo SQLite + Drizzle"]
        Sec["Expo Secure Store"]
    end

    subgraph Shared["packages/domain (@forja/domain)"]
        Zod["Contratos Zod"]
        Formulas["Fórmulas puras\n(1RM, calorías, unidades)"]
        Enums["Enums y tipos"]
    end

    subgraph API["apps/api (@forja/api) — Monolito Modular"]
        Mod["modules/<modulo>/\n(presentation → application → domain ← infrastructure)"]
        Contracts["common/contracts/ + DomainExceptionFilter"]
        DBLayer["database/ (DatabaseService + DrizzleUnitOfWork)"]
    end

    PG[("PostgreSQL 16\n(Docker local / Supabase prod)")]

    UI --> Zustand
    UI --> TQ
    UI --> SQLite
    TQ -->|HTTPS JSON| Mod
    Mobile --> Shared
    API --> Shared
    Mod --> Contracts
    Mod --> DBLayer
    DBLayer --> PG
```

### Fronteras verificadas automáticamente por ESLint

- `apps/api` y `apps/mobile` **no pueden importarse entre sí**; comparten únicamente a través de `@forja/domain`.
- `packages/domain` no puede importar NestJS, React Native, Expo, Drizzle ni `@supabase/*`.
- En `apps/api`, cada módulo de `src/modules/<modulo>/` respeta Clean Architecture interna (`domain` puro, `application` sin infraestructura ni HTTP) y **no puede importar internals de otro módulo** (comunicación exclusiva vía `common/contracts/`).

---

## 3. Estrategia Offline-First y Sincronización

1. **Lecturas y escrituras locales inmediatas:** durante un entrenamiento (modo gym o cardio), las escrituras van primero a **Expo SQLite** (Drizzle) y el estado efímero de sesión (cronómetro, serie en curso, descanso activo) vive en **Zustand**.
2. **IDs generados en cliente (UUID):** permite crear sesiones, series y ejercicios personalizados sin esperar respuesta del servidor ni sufrir colisiones al sincronizar.
3. **Cola de sincronización (`sync_queue` / `sync_status` + `updated_at`):** cada mutación local queda marcada como `PENDING` hasta que el sincronizador la envía a `apps/api` de forma **idempotente** (`upsert` por UUID).
4. **Resolución de conflictos:** para v1, _Last-Write-Wins_ por `updated_at` en entidades editables (rutinas/perfil) y _append-only_ en eventos de entrenamiento (series completadas, registros históricos de peso).

---

## 4. Autenticación y Seguridad

- **Hashing de contraseñas:** `argon2id` en `apps/api/src/modules/auth/infrastructure/`.
- **Tokens JWT:**
  - _Access Token_ de vida corta (15 min).
  - _Refresh Token_ de vida larga (30 días), persistido **hasheado** en PostgreSQL con **rotación** en cada uso y revocación por familia ante detección de reuso.
- **Almacenamiento seguro en móvil:** tokens exclusivamente en `expo-secure-store`.
- **Autorización por propiedad:** todo recurso de usuario valida contra el `userId` extraído del token verificado, nunca contra un `userId` recibido del cliente.
- **Principio de menor privilegio en DB:** la API en runtime usa el rol `forja_app` sin permisos DDL; las migraciones corren con `DATABASE_MIGRATION_URL`.

---

## 5. Distribución y Despliegue

- **Mobile:** EAS Build (`preview` y `production` configurados para generar `.apk` Android descargable directamente sin Play Store) + EAS Update para parches OTA de JS.
- **API:** contenedor Node 22 estándar (`pnpm --filter @forja/api build`), conectado a PostgreSQL mediante `DATABASE_URL`.
- **Migraciones en prod:** ejecutadas como paso previo al despliegue (`pnpm --filter @forja/api db:migrate`), nunca dentro del arranque HTTP.

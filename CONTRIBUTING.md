# Guía para levantar el entorno local (CONTRIBUTING)

Pasos reproducibles para dejar **Forja** andando en una máquina limpia.

## 1. Prerrequisitos

- **Node.js** `>= 22` (ver `.nvmrc`)
- **pnpm** `9.15.x` (`corepack enable` o `npm install -g pnpm@9.15.0`)
- **Docker** y **Docker Compose** (para PostgreSQL 16 local)
- **Git**
- Para probar la app móvil en dispositivo físico: **Expo Go** o un Development Build (Android/iOS).

## 2. Clonar y configurar variables de entorno

```bash
cp .env.example .env
```

> Nunca commitees `.env`. Los valores de `.env.example` sirven tal cual para el entorno local con Docker Compose.

## 3. Instalar dependencias

```bash
pnpm install
```

## 4. Levantar PostgreSQL local y aplicar migraciones

```bash
./scripts/db.sh setup
```

Esto inicia el contenedor `forja-postgres` (PostgreSQL 16), crea el rol limitado `forja_app`, aplica las migraciones Drizzle pendientes y actualiza `db/schema.generated.sql`.

## 5. Verificar que todo compila y pasa tests

```bash
pnpm run lint
pnpm run typecheck
pnpm run build
pnpm run test
```

Los cuatro comandos deben terminar con exit code `0` y sin warnings.

## 6. Ejecutar en desarrollo

En terminales separadas:

```bash
# Backend API (http://localhost:3000/api/v1/health)
pnpm run dev:api

# App móvil (Expo Metro)
pnpm run dev:mobile
```

## 7. Comandos útiles de base de datos

```bash
./scripts/db.sh up             # Levanta Postgres
./scripts/db.sh down           # Apaga Postgres
./scripts/db.sh new <nombre>   # Genera nueva migración SQL con Drizzle
./scripts/db.sh migrate        # Aplica migraciones pendientes
./scripts/db.sh validate       # Verifica integridad de migraciones
./scripts/db.sh dump           # Regenera db/schema.generated.sql
./scripts/db.sh psql           # Abre consola psql
./scripts/db.sh reset          # Recrea el volumen local desde cero (SOLO DEV)
```

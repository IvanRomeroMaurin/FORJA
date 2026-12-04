#!/usr/bin/env bash
set -euo pipefail

# =============================================================================
# scripts/db.sh — Único punto de entrada para operar PostgreSQL y migraciones
# Uso: ./scripts/db.sh <setup|up|down|migrate|new <nombre>|validate|dump|psql|reset>
# =============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

POSTGRES_ADMIN_USER="${POSTGRES_ADMIN_USER:-forja_admin}"
POSTGRES_DB="${POSTGRES_DB:-forja_dev}"
CONTAINER_NAME="forja-postgres"
SCHEMA_SNAPSHOT="$ROOT_DIR/db/schema.generated.sql"

wait_for_db() {
  echo "Esperando a que PostgreSQL esté listo..."
  for _ in $(seq 1 30); do
    if docker exec "$CONTAINER_NAME" pg_isready -U "$POSTGRES_ADMIN_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; then
      echo "PostgreSQL listo."
      return 0
    fi
    sleep 1
  done
  echo "ERROR: PostgreSQL no respondió a tiempo." >&2
  exit 1
}

cmd_up() {
  docker compose up -d postgres
  wait_for_db
}

cmd_down() {
  docker compose down
}

cmd_migrate() {
  echo "Aplicando migraciones Drizzle en apps/api..."
  pnpm --filter @forja/api db:migrate
}

cmd_new() {
  local name="${1:-}"
  if [[ -z "$name" ]]; then
    echo "Uso: ./scripts/db.sh new <nombre_descriptivo>" >&2
    exit 1
  fi
  echo "Generando nueva migración Drizzle: $name"
  pnpm --filter @forja/api db:generate -- --name "$name"
}

cmd_validate() {
  echo "Validando consistencia de migraciones Drizzle..."
  pnpm --filter @forja/api db:check
}

cmd_dump() {
  mkdir -p "$ROOT_DIR/db"
  echo "Generando snapshot del esquema en db/schema.generated.sql..."
  docker exec "$CONTAINER_NAME" pg_dump \
    -U "$POSTGRES_ADMIN_USER" \
    -d "$POSTGRES_DB" \
    --schema-only \
    --no-owner \
    --no-privileges \
    --schema=public \
    | grep -vE '^\\(un)?restrict ' \
    > "$SCHEMA_SNAPSHOT"
  echo "Snapshot actualizado: $SCHEMA_SNAPSHOT"
}

cmd_setup() {
  cmd_up
  cmd_migrate
  cmd_dump
}

cmd_psql() {
  docker exec -it "$CONTAINER_NAME" psql -U "$POSTGRES_ADMIN_USER" -d "$POSTGRES_DB"
}

cmd_reset() {
  echo "Recreando volumen local de PostgreSQL (solo desarrollo)..."
  docker compose down -v
  cmd_setup
}

case "${1:-help}" in
  setup)    cmd_setup ;;
  up)       cmd_up ;;
  down)     cmd_down ;;
  migrate)  cmd_migrate ;;
  new)      cmd_new "${2:-}" ;;
  validate) cmd_validate ;;
  dump)     cmd_dump ;;
  psql)     cmd_psql ;;
  reset)    cmd_reset ;;
  *)
    cat <<'EOF'
Uso: ./scripts/db.sh <comando>

Comandos:
  setup          Levanta Postgres, aplica migraciones y genera db/schema.generated.sql
  up             Levanta el contenedor de Postgres y espera a que esté listo
  down           Detiene los contenedores
  new <nombre>   Genera una nueva migración SQL con Drizzle Kit a partir del schema
  migrate        Aplica las migraciones pendientes sobre DATABASE_MIGRATION_URL
  validate       Valida la integridad del historial de migraciones (drizzle-kit check)
  dump           Exporta el snapshot legible del esquema a db/schema.generated.sql
  psql           Abre una consola psql contra la base local
  reset          Borra el volumen local y ejecuta setup desde cero (SOLO DEV)
EOF
    ;;
esac

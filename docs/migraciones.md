# Migraciones de Base de Datos

Forja mantiene **dos bases de datos relacionales** administradas con **Drizzle ORM**:

1. **PostgreSQL (`apps/api`)**: fuente de verdad en el servidor (Docker Compose en local; Supabase vía `DATABASE_URL` en staging/producción).
2. **SQLite (`apps/mobile`)**: base embebida en el dispositivo (`expo-sqlite`) para funcionamiento offline-first.

---

## 1. PostgreSQL (`apps/api`)

### Único punto de entrada

Operá siempre mediante `./scripts/db.sh`. Nunca ejecutes `ALTER TABLE` manuales ni modifiques tablas por consola en desarrollo o producción.

### Flujo para cambiar el esquema

1. Editá o creá el archivo de esquema en `apps/api/src/database/schema/<modulo>.schema.ts` y reexportalo en `apps/api/src/database/schema/index.ts`.
2. Generá la migración SQL versionada:
   ```bash
   ./scripts/db.sh new <descripcion_corta>
   ```
3. Revisá el archivo `.sql` generado en `apps/api/drizzle/`. Confirmá índices, restricciones (`NOT NULL`, `UNIQUE`, `CHECK`, claves foráneas) y que no haya `DROP` destructivos accidentales.
4. Aplicá la migración localmente y regenerá el snapshot:
   ```bash
   ./scripts/db.sh migrate
   ./scripts/db.sh validate
   ./scripts/db.sh dump
   ```
5. Commiteá el esquema TypeScript, los archivos de `apps/api/drizzle/` (incluido `meta/`) y `db/schema.generated.sql` en el mismo PR.

### Reglas estrictas

- **Una migración ya aplicada nunca se edita.** Si falta una columna o hay un error, creá una migración nueva.
- **Separación de roles:** las migraciones corren con `DATABASE_MIGRATION_URL` (rol dueño/migrador); la API en runtime usa `DATABASE_URL` (rol `forja_app`, sin DDL).
- **En producción (Supabase):** correr las migraciones como paso de despliegue explícito antes de levantar la nueva versión de la API, nunca automáticamente dentro del arranque HTTP de NestJS.

---

## 2. SQLite Local (`apps/mobile`)

### Flujo para cambiar el esquema local

1. Editá `apps/mobile/src/shared/db/schema.ts` (o módulos reexportados desde allí).
2. Generá las migraciones embebibles:
   ```bash
   pnpm --filter @forja/mobile db:generate
   ```
3. Drizzle Kit genera archivos `.sql` y `migrations.js` en `apps/mobile/drizzle/`, que Metro empaqueta gracias a `babel-plugin-inline-import`.
4. Las migraciones locales se aplican al iniciar la app móvil mediante `useMigrations` de `drizzle-orm/expo-sqlite/migrator`.
5. **Regla offline-first:** los cambios de esquema local deben ser retrocompatibles (aditivos) para no perder entrenamientos pendientes de sincronización almacenados en el teléfono del usuario.

---

## 3. Problemas frecuentes (síntoma → causa)

| Síntoma                                                | Causa probable                                                                         | Solución                                                                                     |
| :----------------------------------------------------- | :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| `permission denied for table ...` en runtime de la API | Se creó una tabla con un rol distinto a `forja_admin` o sin `ALTER DEFAULT PRIVILEGES` | Verificar `db/init/01-roles.sql` y otorgar `SELECT, INSERT, UPDATE, DELETE` a `forja_app`.   |
| `drizzle-kit check` falla en CI                        | Se editó a mano un `.sql` existente o faltó commitear `drizzle/meta/_journal.json`     | No editar migraciones viejas; regenerar con `./scripts/db.sh new` y commitear `meta/`.       |
| `./scripts/db.sh setup` falla al conectar              | Docker daemon apagado o puerto `5432` ocupado por otro Postgres                        | Levantar Docker o ajustar `POSTGRES_PORT` en `.env`.                                         |
| `DATABASE_MIGRATION_URL` vacía                         | Falta copiar `.env.example` a `.env`                                                   | Ejecutar `cp .env.example .env`.                                                             |
| Metro falla importando `.sql` en `apps/mobile`         | Falta `sql` en `metro.config.js` o `babel-plugin-inline-import`                        | Verificar `apps/mobile/metro.config.js` y `babel.config.js` y reiniciar Metro con `--clear`. |

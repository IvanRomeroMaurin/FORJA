-- Crea un rol de aplicación sin privilegios de dueño ni DDL.
-- La API se conecta con `forja_app` para que un error en runtime no pueda
-- alterar tablas ni ejecutar DDL; las migraciones corren con `forja_admin`.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'forja_app') THEN
    CREATE ROLE forja_app LOGIN PASSWORD 'forja_local_app_pass' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END
$$;

GRANT CONNECT ON DATABASE forja_dev TO forja_app;
GRANT USAGE ON SCHEMA public TO forja_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO forja_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO forja_app;

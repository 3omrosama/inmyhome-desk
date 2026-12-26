#!/bin/sh
set -eu

# Initializes separated PostgreSQL roles for CoreDesk:
# - coredesk_migrator: schema owner used ONLY during migrations
# - coredesk_app: restricted runtime role with NOBYPASSRLS (enforces PostgreSQL RLS)

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE EXTENSION IF NOT EXISTS pgcrypto;
  CREATE EXTENSION IF NOT EXISTS pg_trgm;

  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'coredesk_migrator') THEN
      CREATE ROLE coredesk_migrator LOGIN PASSWORD '${COREDESK_MIGRATOR_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'coredesk_app') THEN
      CREATE ROLE coredesk_app LOGIN PASSWORD '${COREDESK_APP_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
    END IF;
  END
  \$\$;

  GRANT ALL PRIVILEGES ON DATABASE "${POSTGRES_DB}" TO coredesk_migrator;
  ALTER SCHEMA public OWNER TO coredesk_migrator;
  GRANT USAGE ON SCHEMA public TO coredesk_app;
  REVOKE CREATE ON SCHEMA public FROM PUBLIC;
  REVOKE CREATE ON SCHEMA public FROM coredesk_app;
EOSQL

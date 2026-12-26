-- ============================================================================
-- CoreDesk Security & Data Integrity Migration
-- 1. Domain CHECK constraints
-- 2. Bilingual pg_trgm search indexes
-- 3. Immutable audit & inventory ledger protection (triggers + grants)
-- 4. Restricted coredesk_app (NOBYPASSRLS) role grants
-- 5. PostgreSQL FORCE ROW LEVEL SECURITY on all 24 tenant-owned tables
-- ============================================================================

-- 1. Domain CHECK Constraints
ALTER TABLE "inventory_items"
  ADD CONSTRAINT "chk_inventory_items_quantity_nonneg" CHECK ("quantity" >= 0),
  ADD CONSTRAINT "chk_inventory_items_min_threshold_nonneg" CHECK ("min_threshold" >= 0),
  ADD CONSTRAINT "chk_inventory_items_unit_cost_nonneg" CHECK ("unit_cost_egp" >= 0);

ALTER TABLE "item_requests"
  ADD CONSTRAINT "chk_item_requests_quantity_positive" CHECK ("quantity" >= 1),
  ADD CONSTRAINT "chk_item_requests_cost_nonneg" CHECK ("estimated_cost_egp" >= 0);

ALTER TABLE "assets"
  ADD CONSTRAINT "chk_assets_value_nonneg" CHECK ("value_egp" >= 0);

ALTER TABLE "departments"
  ADD CONSTRAINT "chk_departments_employees_nonneg" CHECK ("employees_count" >= 0),
  ADD CONSTRAINT "chk_departments_budget_nonneg" CHECK ("annual_budget_egp" >= 0);

ALTER TABLE "locations"
  ADD CONSTRAINT "chk_locations_staff_nonneg" CHECK ("staff_count" >= 0);

ALTER TABLE "vendors"
  ADD CONSTRAINT "chk_vendors_contracts_nonneg" CHECK ("active_contracts" >= 0);

ALTER TABLE "sla_policies"
  ADD CONSTRAINT "chk_sla_policies_first_response_pos" CHECK ("first_response_target_min" > 0),
  ADD CONSTRAINT "chk_sla_policies_resolution_pos" CHECK ("resolution_target_min" > 0);

-- 2. Bilingual Trigram Search Indexes (English + Arabic cross-module search)
CREATE INDEX IF NOT EXISTS "idx_tickets_title_en_trgm" ON "tickets" USING gin ("title_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_tickets_title_ar_trgm" ON "tickets" USING gin ("title_ar" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_assets_name_en_trgm" ON "assets" USING gin ("name_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_assets_name_ar_trgm" ON "assets" USING gin ("name_ar" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_inventory_name_en_trgm" ON "inventory_items" USING gin ("name_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_inventory_name_ar_trgm" ON "inventory_items" USING gin ("name_ar" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_employees_name_en_trgm" ON "employees" USING gin ("name_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_employees_name_ar_trgm" ON "employees" USING gin ("name_ar" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_locations_name_en_trgm" ON "locations" USING gin ("name_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_locations_name_ar_trgm" ON "locations" USING gin ("name_ar" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_vendors_name_en_trgm" ON "vendors" USING gin ("name_en" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "idx_vendors_name_ar_trgm" ON "vendors" USING gin ("name_ar" gin_trgm_ops);

-- 3. Immutable Audit & Inventory Ledger Triggers
CREATE OR REPLACE FUNCTION prevent_immutable_record_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Records in table "%" are strictly immutable (% not permitted)', TG_TABLE_NAME, TG_OP
    USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_immutable_record_mutation();

CREATE TRIGGER trg_platform_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON "platform_audit_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_immutable_record_mutation();

CREATE TRIGGER trg_inventory_transactions_immutable
  BEFORE UPDATE OR DELETE ON "inventory_transactions"
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_immutable_record_mutation();

-- 4. Verify Restricted Runtime Application Role (coredesk_app with NOBYPASSRLS)
-- Role creation is handled during DB bootstrap (deploy/postgres/init-roles.sh).
-- Non-superuser coredesk_migrator verifies the role exists and is strictly hardened.
DO $$
DECLARE
  app_role RECORD;
BEGIN
  SELECT rolsuper, rolbypassrls
    INTO app_role
    FROM pg_roles
   WHERE rolname = 'coredesk_app';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Required runtime role "coredesk_app" does not exist. Run deploy/postgres/init-roles.sh first.';
  END IF;

  IF app_role.rolsuper OR app_role.rolbypassrls THEN
    RAISE EXCEPTION 'Security violation: role "coredesk_app" MUST have NOSUPERUSER and NOBYPASSRLS.';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO coredesk_app;

-- Global / platform operational tables
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "tenants",
  "users",
  "user_identities",
  "user_sessions",
  "user_preferences",
  "permissions"
TO coredesk_app;

-- Tenant-owned mutable operational tables
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "roles",
  "role_permissions",
  "tenant_memberships",
  "workspace_invitations",
  "locations",
  "departments",
  "employees",
  "vendors",
  "sla_calendars",
  "sla_calendar_holidays",
  "sla_policies",
  "tickets",
  "ticket_comments",
  "assets",
  "inventory_items",
  "item_requests",
  "tasks",
  "maintenance_records",
  "notifications",
  "attachments",
  "monthly_metrics_snapshots",
  "tenant_sequences"
TO coredesk_app;

-- Strictly append-only tables: SELECT & INSERT ONLY (explicitly revoke UPDATE, DELETE, TRUNCATE)
REVOKE ALL ON "audit_logs", "platform_audit_logs", "inventory_transactions" FROM coredesk_app;
GRANT SELECT, INSERT ON "audit_logs", "platform_audit_logs", "inventory_transactions" TO coredesk_app;

-- 5. PostgreSQL FORCE ROW LEVEL SECURITY on ALL 24 Tenant-Owned Tables
-- Standard fail-closed tenant isolation policy (22 tables)
DO $$
DECLARE
  tbl TEXT;
  standard_tenant_tables TEXT[] := ARRAY[
    'roles',
    'role_permissions',
    'locations',
    'departments',
    'employees',
    'vendors',
    'sla_calendars',
    'sla_calendar_holidays',
    'sla_policies',
    'tickets',
    'ticket_comments',
    'assets',
    'inventory_items',
    'inventory_transactions',
    'item_requests',
    'tasks',
    'maintenance_records',
    'notifications',
    'attachments',
    'audit_logs',
    'monthly_metrics_snapshots',
    'tenant_sequences'
  ];
BEGIN
  FOREACH tbl IN ARRAY standard_tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format($pol$
      CREATE POLICY tenant_isolation_all ON %I
        AS PERMISSIVE
        FOR ALL
        TO coredesk_app
        USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
        WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
    $pol$, tbl);
  END LOOP;
END
$$;

-- tenant_memberships: FORCE RLS with fail-closed dual-context SELECT (tenant_id OR own user_id)
-- and strict tenant_id-only writes (INSERT/UPDATE/DELETE)
ALTER TABLE "tenant_memberships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tenant_memberships" FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_memberships_select ON "tenant_memberships"
  AS PERMISSIVE
  FOR SELECT
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
  );

CREATE POLICY tenant_memberships_insert ON "tenant_memberships"
  AS PERMISSIVE
  FOR INSERT
  TO coredesk_app
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

CREATE POLICY tenant_memberships_update ON "tenant_memberships"
  AS PERMISSIVE
  FOR UPDATE
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

CREATE POLICY tenant_memberships_delete ON "tenant_memberships"
  AS PERMISSIVE
  FOR DELETE
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

-- workspace_invitations: FORCE RLS with fail-closed dual-context SELECT (tenant_id OR exact token_hash)
-- and strict tenant_id-only writes (INSERT/UPDATE/DELETE)
ALTER TABLE "workspace_invitations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workspace_invitations" FORCE ROW LEVEL SECURITY;

CREATE POLICY workspace_invitations_select ON "workspace_invitations"
  AS PERMISSIVE
  FOR SELECT
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR token_hash = NULLIF(current_setting('app.invitation_token_hash', true), '')
  );

CREATE POLICY workspace_invitations_insert ON "workspace_invitations"
  AS PERMISSIVE
  FOR INSERT
  TO coredesk_app
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

CREATE POLICY workspace_invitations_update ON "workspace_invitations"
  AS PERMISSIVE
  FOR UPDATE
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

CREATE POLICY workspace_invitations_delete ON "workspace_invitations"
  AS PERMISSIVE
  FOR DELETE
  TO coredesk_app
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

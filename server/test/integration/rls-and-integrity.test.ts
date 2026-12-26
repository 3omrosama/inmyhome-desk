import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { PrismaClient } from '@prisma/client';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { PinoLogger } from 'nestjs-pino';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  assertDemoSeedAllowed,
  resolveDemoUserPassword,
  seedDemo,
} from '../../prisma/seeds/demo.seed';
import { PERMISSIONS_CATALOG } from '../../prisma/seeds/permissions.catalog';
import { seedProduction } from '../../prisma/seeds/production.seed';
import { EnvConfig } from '../../src/config/env';
import {
  PrismaService,
  PrismaTenantService,
} from '../../src/infrastructure/prisma/prisma.service';

const ALL_24_TENANT_TABLES = [
  'roles',
  'role_permissions',
  'tenant_memberships',
  'workspace_invitations',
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
  'tenant_sequences',
] as const;

const IMMUTABLE_TABLES = [
  'audit_logs',
  'platform_audit_logs',
  'inventory_transactions',
] as const;

describe('Phase 1 — PostgreSQL 16 Multi-Tenant RLS, Immutability, Constraints & Seeding', () => {
  let container: StartedPostgreSqlContainer;
  let migratorUrl: string;
  let appUrl: string;
  let migratorPrisma: PrismaClient;
  let appPrisma: PrismaService;
  let tenantService: PrismaTenantService;

  let tenantNileId: string;
  let tenantMedId: string;
  let tenantMspId: string;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('coredesk_test')
      .withUsername('postgres')
      .withPassword('postgres_test_pw')
      .start();

    const host = container.getHost();
    const port = container.getPort();
    const db = container.getDatabase();

    // Provision separated roles identical to deploy/postgres/init-roles.sh
    const superClient = new Client({
      connectionString: container.getConnectionUri(),
    });
    await superClient.connect();
    await superClient.query(`
      CREATE EXTENSION IF NOT EXISTS pgcrypto;
      CREATE EXTENSION IF NOT EXISTS pg_trgm;
      CREATE ROLE coredesk_migrator LOGIN PASSWORD 'migrator_test_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE;
      CREATE ROLE coredesk_app LOGIN PASSWORD 'app_test_pw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
      GRANT ALL PRIVILEGES ON DATABASE "${db}" TO coredesk_migrator;
      ALTER SCHEMA public OWNER TO coredesk_migrator;
      GRANT USAGE ON SCHEMA public TO coredesk_app;
      REVOKE CREATE ON SCHEMA public FROM PUBLIC;
      REVOKE CREATE ON SCHEMA public FROM coredesk_app;
    `);
    await superClient.end();

    migratorUrl = `postgresql://coredesk_migrator:migrator_test_pw@${host}:${port}/${db}?schema=public`;
    appUrl = `postgresql://coredesk_app:app_test_pw@${host}:${port}/${db}?schema=public`;

    // Execute real Prisma SQL migrations using coredesk_migrator
    const serverRoot = path.resolve(__dirname, '../..');
    execFileSync(
      path.join(serverRoot, 'node_modules/.bin/prisma'),
      ['migrate', 'deploy'],
      {
        cwd: serverRoot,
        env: {
          ...process.env,
          DATABASE_URL: migratorUrl,
        },
        stdio: 'pipe',
      },
    );

    migratorPrisma = new PrismaClient({
      datasources: { db: { url: migratorUrl } },
    });
    await migratorPrisma.$connect();

    // Instantiate runtime PrismaService using restricted coredesk_app (NOBYPASSRLS)
    process.env.DATABASE_URL = appUrl;
    appPrisma = new PrismaService();
    await appPrisma.$connect();
    tenantService = new PrismaTenantService(appPrisma);
  });

  afterAll(async () => {
    if (appPrisma) await appPrisma.$disconnect();
    if (migratorPrisma) await migratorPrisma.$disconnect();
    if (container) await container.stop();
  });

  // ==========================================================================
  // 1. Role & RLS Structural Verification
  // ==========================================================================
  describe('1. PostgreSQL role hardening & FORCE RLS coverage', () => {
    it('enforces NOSUPERUSER and NOBYPASSRLS on runtime role coredesk_app', async () => {
      const roles = await migratorPrisma.$queryRaw<
        Array<{ rolname: string; rolsuper: boolean; rolbypassrls: boolean }>
      >`
        SELECT rolname, rolsuper, rolbypassrls
        FROM pg_roles
        WHERE rolname = 'coredesk_app'
      `;

      expect(roles).toHaveLength(1);
      expect(roles[0].rolsuper).toBe(false);
      expect(roles[0].rolbypassrls).toBe(false);
    });

    it('enables and FORCES Row-Level Security on all 24 tenant-owned tables', async () => {
      const rows = await migratorPrisma.$queryRaw<
        Array<{
          relname: string;
          relrowsecurity: boolean;
          relforcerowsecurity: boolean;
        }>
      >`
        SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind = 'r'
          AND c.relname = ANY(${[...ALL_24_TENANT_TABLES]})
      `;

      expect(rows).toHaveLength(ALL_24_TENANT_TABLES.length);
      for (const row of rows) {
        expect(row.relrowsecurity, `${row.relname} must have RLS enabled`).toBe(
          true,
        );
        expect(
          row.relforcerowsecurity,
          `${row.relname} must FORCE RLS`,
        ).toBe(true);
      }
    });

    it('grants ONLY SELECT and INSERT (no UPDATE/DELETE/TRUNCATE) on immutable tables to coredesk_app', async () => {
      for (const table of IMMUTABLE_TABLES) {
        const privs = await migratorPrisma.$queryRaw<
          Array<{
            can_select: boolean;
            can_insert: boolean;
            can_update: boolean;
            can_delete: boolean;
            can_truncate: boolean;
          }>
        >`
          SELECT
            has_table_privilege('coredesk_app', ${table}, 'SELECT') AS can_select,
            has_table_privilege('coredesk_app', ${table}, 'INSERT') AS can_insert,
            has_table_privilege('coredesk_app', ${table}, 'UPDATE') AS can_update,
            has_table_privilege('coredesk_app', ${table}, 'DELETE') AS can_delete,
            has_table_privilege('coredesk_app', ${table}, 'TRUNCATE') AS can_truncate
        `;

        expect(privs[0].can_select, `${table} SELECT`).toBe(true);
        expect(privs[0].can_insert, `${table} INSERT`).toBe(true);
        expect(privs[0].can_update, `${table} UPDATE must be revoked`).toBe(
          false,
        );
        expect(privs[0].can_delete, `${table} DELETE must be revoked`).toBe(
          false,
        );
        expect(privs[0].can_truncate, `${table} TRUNCATE must be revoked`).toBe(
          false,
        );
      }
    });
  });

  // ==========================================================================
  // 2. Production Seed vs. Gated Demo Seed Separation
  // ==========================================================================
  describe('2. Production initialization vs. gated demo seeding', () => {
    it('seedProduction populates only canonical permissions with 0 tenants and 0 users, and is idempotent', async () => {
      const first = await seedProduction(appPrisma);
      const second = await seedProduction(appPrisma);

      expect(first.permissionsCount).toBe(PERMISSIONS_CATALOG.length);
      expect(second.permissionsCount).toBe(PERMISSIONS_CATALOG.length);

      expect(await appPrisma.permission.count()).toBe(
        PERMISSIONS_CATALOG.length,
      );
      expect(await appPrisma.tenant.count()).toBe(0);
      expect(await appPrisma.user.count()).toBe(0);
    });

    it('refuses demo seeding in production, without ALLOW_DEMO_SEED=true, or without explicit DEMO_USER_PASSWORD (>= 12 chars)', async () => {
      expect(() =>
        assertDemoSeedAllowed({
          NODE_ENV: 'production',
          ALLOW_DEMO_SEED: 'true',
        }),
      ).toThrow(/NEVER run when NODE_ENV=production/);

      expect(() =>
        assertDemoSeedAllowed({
          NODE_ENV: 'development',
          ALLOW_DEMO_SEED: 'false',
        }),
      ).toThrow(/ALLOW_DEMO_SEED=true/);

      expect(() => assertDemoSeedAllowed({ NODE_ENV: 'test' })).toThrow(
        /ALLOW_DEMO_SEED=true/,
      );

      // Explicit DEMO_USER_PASSWORD required with zero fallback
      expect(() => resolveDemoUserPassword({})).toThrow(
        /DEMO_USER_PASSWORD must be explicitly provided/,
      );
      expect(() =>
        resolveDemoUserPassword({ DEMO_USER_PASSWORD: '   ' }),
      ).toThrow(/DEMO_USER_PASSWORD must be explicitly provided/);
      expect(() =>
        resolveDemoUserPassword({ DEMO_USER_PASSWORD: 'shortpw123' }),
      ).toThrow(/at least 12 characters/);

      await expect(
        seedDemo(appPrisma, { NODE_ENV: 'test', ALLOW_DEMO_SEED: 'true' }),
      ).rejects.toThrow(/DEMO_USER_PASSWORD must be explicitly provided/);
    });

    it('seeds all 3 isolated demo workspaces using restricted coredesk_app role and is idempotent', async () => {
      const env = {
        NODE_ENV: 'test',
        ALLOW_DEMO_SEED: 'true',
        DEMO_USER_PASSWORD: 'TestDemoPassword!2026',
      };

      const res1 = await seedDemo(appPrisma, env);
      const res2 = await seedDemo(appPrisma, env);

      expect(res1.tenantSlugs).toEqual(['ws-nile', 'ws-med', 'ws-msp']);
      expect(res2.tenantSlugs).toEqual(['ws-nile', 'ws-med', 'ws-msp']);

      const tenants = await appPrisma.tenant.findMany({
        orderBy: { slug: 'asc' },
      });
      expect(tenants.map((t) => t.slug)).toEqual([
        'ws-med',
        'ws-msp',
        'ws-nile',
      ]);

      tenantNileId = tenants.find((t) => t.slug === 'ws-nile')!.id;
      tenantMedId = tenants.find((t) => t.slug === 'ws-med')!.id;
      tenantMspId = tenants.find((t) => t.slug === 'ws-msp')!.id;

      // Demo seed must never create platform super_admins
      const platformAdmins = await appPrisma.user.count({
        where: { isPlatformAdmin: true },
      });
      expect(platformAdmins).toBe(0);

      // Verify exact record counts per tenant under RLS
      const nileCounts = await tenantService.withTenant(
        tenantNileId,
        async (tx) => ({
          locations: await tx.location.count(),
          departments: await tx.department.count(),
          employees: await tx.employee.count(),
          vendors: await tx.vendor.count(),
          tickets: await tx.ticket.count(),
          assets: await tx.asset.count(),
          inventory: await tx.inventoryItem.count(),
          inventoryTx: await tx.inventoryTransaction.count(),
          tasks: await tx.task.count(),
          requests: await tx.itemRequest.count(),
          maintenance: await tx.maintenanceRecord.count(),
          notifications: await tx.notification.count(),
          trends: await tx.monthlyMetricsSnapshot.count(),
        }),
      );

      expect(nileCounts).toEqual({
        locations: 5,
        departments: 5,
        employees: 6,
        vendors: 4,
        tickets: 12,
        assets: 12,
        inventory: 12,
        inventoryTx: 12,
        tasks: 5,
        requests: 4,
        maintenance: 4,
        notifications: 4,
        trends: 6,
      });

      const medTickets = await tenantService.withTenant(tenantMedId, (tx) =>
        tx.ticket.count(),
      );
      const mspTickets = await tenantService.withTenant(tenantMspId, (tx) =>
        tx.ticket.count(),
      );
      expect(medTickets).toBe(5);
      expect(mspTickets).toBe(4);
    });
  });

  // ==========================================================================
  // 3. Exhaustive 24-Table Cross-Tenant DML Isolation & Fail-Closed RLS
  // ==========================================================================
  describe('3. Exhaustive 24-table cross-tenant DML isolation & fail-closed RLS (as coredesk_app)', () => {
    it('fails closed on ALL 24 tenant tables when app.current_tenant_id is unset', async () => {
      for (const table of ALL_24_TENANT_TABLES) {
        const result = await appPrisma.$queryRawUnsafe<
          Array<{ count: bigint }>
        >(`SELECT COUNT(*)::bigint AS count FROM "${table}"`);
        expect(
          Number(result[0].count),
          `Unscoped SELECT on ${table} must return 0 rows`,
        ).toBe(0);
      }

      // Unscoped INSERT must be rejected by RLS WITH CHECK
      await expect(
        appPrisma.location.create({
          data: {
            tenantId: tenantNileId,
            nameEn: 'Unauthorized Site',
            nameAr: 'موقع غير مصرح',
            governorateEn: 'Cairo',
            governorateAr: 'القاهرة',
            addressEn: 'Test St',
            addressAr: 'شارع اختبار',
            managerLabelEn: 'Test',
            managerLabelAr: 'اختبار',
            staffCount: 1,
          },
        }),
      ).rejects.toThrow(/row-level security policy/);
    });

    it('rejects cross-tenant SELECT, INSERT, UPDATE, and DELETE across ALL 24 tenant-owned tables as coredesk_app', async () => {
      // Step A: Ensure Tenant B (ws-med) has at least 1 live row in EVERY ONE of the 24 tenant tables
      const karim = await appPrisma.user.findUniqueOrThrow({
        where: { email: 'karim.elmasry@company.example' },
      });
      const noha = await appPrisma.user.findUniqueOrThrow({
        where: { email: 'noha.hassan@company.example' },
      });
      const anyPermission = await appPrisma.permission.findFirstOrThrow();

      const medRefs = await tenantService.withTenant(
        tenantMedId,
        async (tx) => {
          const role = await tx.role.findFirstOrThrow();
          const calendar = await tx.slaCalendar.findFirstOrThrow();
          const location = await tx.location.findFirstOrThrow();
          const ticket = await tx.ticket.findFirstOrThrow();
          const invItem = await tx.inventoryItem.findFirstOrThrow();

          // Populate the 5 tables not seeded by demo.seed.ts so all 24 tables have live Tenant B rows
          await tx.workspaceInvitation.create({
            data: {
              tenantId: tenantMedId,
              email: 'med.invitee@alexlogistics.example',
              roleId: role.id,
              tokenHash: createHash('sha256')
                .update('med-seed-invite-token')
                .digest('hex'),
              expiresAt: new Date(Date.now() + 72 * 3600_000),
            },
          });

          await tx.slaCalendarHoliday.create({
            data: {
              tenantId: tenantMedId,
              calendarId: calendar.id,
              holidayDate: new Date('2026-07-23T00:00:00Z'),
              labelEn: 'Revolution Day',
              labelAr: 'عيد الثورة',
            },
          });

          await tx.ticketComment.create({
            data: {
              tenantId: tenantMedId,
              ticketId: ticket.id,
              authorUserId: karim.id,
              body: 'Tenant B internal comment',
              isInternal: true,
            },
          });

          await tx.attachment.create({
            data: {
              tenantId: tenantMedId,
              entityType: 'ticket',
              entityId: ticket.id,
              storageKey: `tenants/${tenantMedId}/ticket/${ticket.id}/test.pdf`,
              filename: 'test.pdf',
              mimeType: 'application/pdf',
              sizeBytes: BigInt(1024),
              uploadedByUserId: karim.id,
            },
          });

          await tx.auditLog.create({
            data: {
              tenantId: tenantMedId,
              actorUserId: karim.id,
              action: 'TENANT_B_BASELINE_EVENT',
              entityType: 'ticket',
              entityId: ticket.id,
            },
          });

          return {
            roleId: role.id,
            calendarId: calendar.id,
            locationId: location.id,
            ticketId: ticket.id,
            invItemId: invItem.id,
          };
        },
      );

      // Create an unused permission for cross-tenant role_permissions INSERT test
      const extraPerm = await appPrisma.permission.upsert({
        where: { code: 'test:rls_probe' },
        update: {},
        create: {
          code: 'test:rls_probe',
          resource: 'test',
          action: 'rls_probe',
        },
      });

      interface TableDmlSpec {
        table: (typeof ALL_24_TENANT_TABLES)[number];
        immutable?: boolean;
        crossTenantInsertSql: string;
        crossTenantUpdateSql: string;
        crossTenantDeleteSql: string;
      }

      const dmlSpecs: TableDmlSpec[] = [
        {
          table: 'roles',
          crossTenantInsertSql: `INSERT INTO "roles" ("tenant_id", "code", "name_en", "name_ar") VALUES ('${tenantMedId}', 'injected_role', 'Injected', 'محقون')`,
          crossTenantUpdateSql: `UPDATE "roles" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "roles" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'role_permissions',
          crossTenantInsertSql: `INSERT INTO "role_permissions" ("tenant_id", "role_id", "permission_id") VALUES ('${tenantMedId}', '${medRefs.roleId}', '${extraPerm.id}')`,
          crossTenantUpdateSql: `UPDATE "role_permissions" SET "permission_id" = '${anyPermission.id}' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "role_permissions" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'tenant_memberships',
          crossTenantInsertSql: `INSERT INTO "tenant_memberships" ("tenant_id", "user_id", "role_id", "updated_at") VALUES ('${tenantMedId}', '${noha.id}', '${medRefs.roleId}', NOW())`,
          crossTenantUpdateSql: `UPDATE "tenant_memberships" SET "status" = 'suspended' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "tenant_memberships" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'workspace_invitations',
          crossTenantInsertSql: `INSERT INTO "workspace_invitations" ("tenant_id", "email", "role_id", "token_hash", "expires_at") VALUES ('${tenantMedId}', 'evil@example.com', '${medRefs.roleId}', '${createHash('sha256').update('evil-inv').digest('hex')}', NOW() + INTERVAL '1 day')`,
          crossTenantUpdateSql: `UPDATE "workspace_invitations" SET "revoked_at" = NOW() WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "workspace_invitations" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'locations',
          crossTenantInsertSql: `INSERT INTO "locations" ("tenant_id", "name_en", "name_ar", "governorate_en", "governorate_ar", "address_en", "address_ar", "manager_label_en", "manager_label_ar", "updated_at") VALUES ('${tenantMedId}', 'Evil', 'شرير', 'Cairo', 'القاهرة', 'Addr', 'عنوان', 'Mgr', 'مدير', NOW())`,
          crossTenantUpdateSql: `UPDATE "locations" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "locations" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'departments',
          crossTenantInsertSql: `INSERT INTO "departments" ("tenant_id", "name_en", "name_ar", "head_label_en", "head_label_ar", "updated_at") VALUES ('${tenantMedId}', 'Evil Dept', 'قسم', 'Head', 'رئيس', NOW())`,
          crossTenantUpdateSql: `UPDATE "departments" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "departments" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'employees',
          crossTenantInsertSql: `INSERT INTO "employees" ("tenant_id", "code", "name_en", "name_ar", "role_en", "role_ar", "department_label_en", "department_label_ar", "location_id", "email", "initials", "updated_at") VALUES ('${tenantMedId}', 'ALX-999', 'Evil Emp', 'موظف', 'Role', 'دور', 'IT', 'تقنية', '${medRefs.locationId}', 'evil@alexlogistics.example', 'EE', NOW())`,
          crossTenantUpdateSql: `UPDATE "employees" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "employees" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'vendors',
          crossTenantInsertSql: `INSERT INTO "vendors" ("tenant_id", "name_en", "name_ar", "category_en", "category_ar", "contact_name_en", "contact_name_ar", "phone", "sla_tier_en", "sla_tier_ar", "contract_expiry", "updated_at") VALUES ('${tenantMedId}', 'Evil Vnd', 'مورد', 'Cat', 'فئة', 'Contact', 'جهة', '+201000000000', 'Gold', 'ذهبي', CURRENT_DATE, NOW())`,
          crossTenantUpdateSql: `UPDATE "vendors" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "vendors" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'sla_calendars',
          crossTenantInsertSql: `INSERT INTO "sla_calendars" ("tenant_id", "name", "updated_at") VALUES ('${tenantMedId}', 'Evil Cal', NOW())`,
          crossTenantUpdateSql: `UPDATE "sla_calendars" SET "name" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "sla_calendars" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'sla_calendar_holidays',
          crossTenantInsertSql: `INSERT INTO "sla_calendar_holidays" ("tenant_id", "calendar_id", "holiday_date", "label_en", "label_ar") VALUES ('${tenantMedId}', '${medRefs.calendarId}', '2026-10-06', 'Oct 6', '6 أكتوبر')`,
          crossTenantUpdateSql: `UPDATE "sla_calendar_holidays" SET "label_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "sla_calendar_holidays" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'sla_policies',
          crossTenantInsertSql: `INSERT INTO "sla_policies" ("tenant_id", "calendar_id", "priority", "first_response_target_min", "resolution_target_min", "target_label", "updated_at") VALUES ('${tenantMedId}', '${medRefs.calendarId}', 'low', 10, 60, '1h', NOW())`,
          crossTenantUpdateSql: `UPDATE "sla_policies" SET "target_label" = '99h' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "sla_policies" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'tickets',
          crossTenantInsertSql: `INSERT INTO "tickets" ("tenant_id", "ticket_code", "title_en", "title_ar", "description_en", "description_ar", "category_en", "category_ar", "requester_label_en", "requester_label_ar", "department_label_en", "department_label_ar", "location_id", "assignee_label_en", "assignee_label_ar", "sla_target_minutes", "sla_target_label", "sla_due_at", "updated_at") VALUES ('${tenantMedId}', 'INC-9901', 'Evil', 'شرير', 'Desc', 'وصف', 'Net', 'شبكات', 'Req', 'طالب', 'IT', 'تقنية', '${medRefs.locationId}', 'Asgn', 'مسؤول', 60, '1h', NOW() + INTERVAL '1 hour', NOW())`,
          crossTenantUpdateSql: `UPDATE "tickets" SET "title_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "tickets" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'ticket_comments',
          crossTenantInsertSql: `INSERT INTO "ticket_comments" ("tenant_id", "ticket_id", "author_user_id", "body") VALUES ('${tenantMedId}', '${medRefs.ticketId}', '${karim.id}', 'Evil comment')`,
          crossTenantUpdateSql: `UPDATE "ticket_comments" SET "body" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "ticket_comments" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'assets',
          crossTenantInsertSql: `INSERT INTO "assets" ("tenant_id", "tag", "name_en", "name_ar", "model", "serial", "category_key", "assigned_to_label_en", "assigned_to_label_ar", "department_label_en", "department_label_ar", "location_id", "warranty_until", "value_egp", "updated_at") VALUES ('${tenantMedId}', 'ALX-LPT-9999', 'Evil Asset', 'أصل', 'Model', 'SN999', 'laptops', 'Pool', 'مخزن', 'IT', 'تقنية', '${medRefs.locationId}', CURRENT_DATE, 1000, NOW())`,
          crossTenantUpdateSql: `UPDATE "assets" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "assets" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'inventory_items',
          crossTenantInsertSql: `INSERT INTO "inventory_items" ("tenant_id", "sku", "name_en", "name_ar", "category_key", "location_id", "quantity", "min_threshold", "unit_cost_egp", "updated_at") VALUES ('${tenantMedId}', 'EVIL-SKU-1', 'Evil Item', 'صنف', 'laptops', '${medRefs.locationId}', 1, 1, 1000, NOW())`,
          crossTenantUpdateSql: `UPDATE "inventory_items" SET "name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "inventory_items" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'inventory_transactions',
          immutable: true,
          crossTenantInsertSql: `INSERT INTO "inventory_transactions" ("tenant_id", "inventory_item_id", "delta", "quantity_before", "quantity_after", "reason") VALUES ('${tenantMedId}', '${medRefs.invItemId}', 1, 1, 2, 'Cross-tenant injection')`,
          crossTenantUpdateSql: `UPDATE "inventory_transactions" SET "reason" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "inventory_transactions" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'item_requests',
          crossTenantInsertSql: `INSERT INTO "item_requests" ("tenant_id", "request_code", "item_name_en", "item_name_ar", "requester_label_en", "requester_label_ar", "department_label_en", "department_label_ar", "quantity", "estimated_cost_egp", "location_id", "updated_at") VALUES ('${tenantMedId}', 'PR-9901', 'Evil Req', 'طلب', 'Req', 'طالب', 'IT', 'تقنية', 1, 1000, '${medRefs.locationId}', NOW())`,
          crossTenantUpdateSql: `UPDATE "item_requests" SET "item_name_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "item_requests" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'tasks',
          crossTenantInsertSql: `INSERT INTO "tasks" ("tenant_id", "title_en", "title_ar", "category_en", "category_ar", "due_label_en", "due_label_ar", "assignee_label_en", "assignee_label_ar", "location_id", "updated_at") VALUES ('${tenantMedId}', 'Evil Task', 'مهمة', 'Ops', 'عمليات', 'Today', 'اليوم', 'Asgn', 'مسؤول', '${medRefs.locationId}', NOW())`,
          crossTenantUpdateSql: `UPDATE "tasks" SET "title_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "tasks" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'maintenance_records',
          crossTenantInsertSql: `INSERT INTO "maintenance_records" ("tenant_id", "maintenance_code", "title_en", "title_ar", "asset_tag", "location_id", "vendor_label_en", "vendor_label_ar", "scheduled_date", "type_en", "type_ar", "updated_at") VALUES ('${tenantMedId}', 'MNT-9901', 'Evil Maint', 'صيانة', 'TAG-1', '${medRefs.locationId}', 'Vnd', 'مورد', CURRENT_DATE, 'Prev', 'وقائية', NOW())`,
          crossTenantUpdateSql: `UPDATE "maintenance_records" SET "title_en" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "maintenance_records" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'notifications',
          crossTenantInsertSql: `INSERT INTO "notifications" ("tenant_id", "title_en", "title_ar", "detail_en", "detail_ar", "type", "target_section") VALUES ('${tenantMedId}', 'Evil Alert', 'تنبيه', 'Detail', 'تفاصيل', 'ticket', 'tickets')`,
          crossTenantUpdateSql: `UPDATE "notifications" SET "is_read" = true WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "notifications" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'attachments',
          crossTenantInsertSql: `INSERT INTO "attachments" ("tenant_id", "entity_type", "entity_id", "storage_key", "filename", "mime_type", "size_bytes") VALUES ('${tenantMedId}', 'ticket', '${randomUUID()}', 'tenants/${tenantMedId}/evil/${randomUUID()}.bin', 'evil.bin', 'application/octet-stream', 10)`,
          crossTenantUpdateSql: `UPDATE "attachments" SET "filename" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "attachments" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'audit_logs',
          immutable: true,
          crossTenantInsertSql: `INSERT INTO "audit_logs" ("tenant_id", "action", "entity_type", "entity_id") VALUES ('${tenantMedId}', 'EVIL_AUDIT', 'ticket', 'INC-1')`,
          crossTenantUpdateSql: `UPDATE "audit_logs" SET "action" = 'TAMPERED' WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "audit_logs" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'monthly_metrics_snapshots',
          crossTenantInsertSql: `INSERT INTO "monthly_metrics_snapshots" ("tenant_id", "year_month", "month_en", "month_ar", "tickets_created", "tickets_resolved", "sla_compliance_pct") VALUES ('${tenantMedId}', '2027-01', 'Jan', 'يناير', 1, 1, 100.00)`,
          crossTenantUpdateSql: `UPDATE "monthly_metrics_snapshots" SET "tickets_created" = 9999 WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "monthly_metrics_snapshots" WHERE "tenant_id" = '${tenantMedId}'`,
        },
        {
          table: 'tenant_sequences',
          crossTenantInsertSql: `INSERT INTO "tenant_sequences" ("tenant_id", "seq_key", "current_value") VALUES ('${tenantMedId}', 'evil_seq', 1)`,
          crossTenantUpdateSql: `UPDATE "tenant_sequences" SET "current_value" = 99999 WHERE "tenant_id" = '${tenantMedId}'`,
          crossTenantDeleteSql: `DELETE FROM "tenant_sequences" WHERE "tenant_id" = '${tenantMedId}'`,
        },
      ];

      // Confirm 100% 1-to-1 coverage of all 24 tenant tables
      expect(dmlSpecs.map((s) => s.table).sort()).toEqual(
        [...ALL_24_TENANT_TABLES].sort(),
      );

      for (const spec of dmlSpecs) {
        // Precondition: Tenant B actually has >= 1 row in this table
        const countBefore = await tenantService.withTenant(
          tenantMedId,
          async (tx) => {
            const rows = await tx.$queryRawUnsafe<Array<{ count: bigint }>>(
              `SELECT COUNT(*)::bigint AS count FROM "${spec.table}" WHERE "tenant_id" = '${tenantMedId}'`,
            );
            return Number(rows[0].count);
          },
        );
        expect(
          countBefore,
          `Precondition failed: Tenant B must have >= 1 row in ${spec.table}`,
        ).toBeGreaterThanOrEqual(1);

        // 1. Cross-tenant SELECT from Tenant A must return 0 rows
        const leakedSelect = await tenantService.withTenant(
          tenantNileId,
          async (tx) => {
            const rows = await tx.$queryRawUnsafe<Array<{ count: bigint }>>(
              `SELECT COUNT(*)::bigint AS count FROM "${spec.table}" WHERE "tenant_id" = '${tenantMedId}'`,
            );
            return Number(rows[0].count);
          },
        );
        expect(
          leakedSelect,
          `Cross-tenant SELECT on ${spec.table} leaked rows`,
        ).toBe(0);

        // 2. Cross-tenant INSERT from Tenant A targeting Tenant B must be rejected by RLS WITH CHECK
        await expect(
          tenantService.withTenant(tenantNileId, (tx) =>
            tx.$executeRawUnsafe(spec.crossTenantInsertSql),
          ),
          `Cross-tenant INSERT on ${spec.table} must fail RLS WITH CHECK`,
        ).rejects.toThrow(
          new RegExp(`row-level security policy for table "${spec.table}"`),
        );

        // 3. Cross-tenant UPDATE from Tenant A targeting Tenant B
        if (spec.immutable) {
          await expect(
            tenantService.withTenant(tenantNileId, (tx) =>
              tx.$executeRawUnsafe(spec.crossTenantUpdateSql),
            ),
            `Cross-tenant UPDATE on immutable table ${spec.table} must be denied`,
          ).rejects.toThrow(/permission denied|strictly immutable/);
        } else {
          const updated = await tenantService.withTenant(tenantNileId, (tx) =>
            tx.$executeRawUnsafe(spec.crossTenantUpdateSql),
          );
          expect(
            updated,
            `Cross-tenant UPDATE on ${spec.table} must affect 0 rows`,
          ).toBe(0);
        }

        // 4. Cross-tenant DELETE from Tenant A targeting Tenant B
        if (spec.immutable) {
          await expect(
            tenantService.withTenant(tenantNileId, (tx) =>
              tx.$executeRawUnsafe(spec.crossTenantDeleteSql),
            ),
            `Cross-tenant DELETE on immutable table ${spec.table} must be denied`,
          ).rejects.toThrow(/permission denied|strictly immutable/);
        } else {
          const deleted = await tenantService.withTenant(tenantNileId, (tx) =>
            tx.$executeRawUnsafe(spec.crossTenantDeleteSql),
          );
          expect(
            deleted,
            `Cross-tenant DELETE on ${spec.table} must affect 0 rows`,
          ).toBe(0);
        }

        // Postcondition: Tenant B's row count is completely intact
        const countAfter = await tenantService.withTenant(
          tenantMedId,
          async (tx) => {
            const rows = await tx.$queryRawUnsafe<Array<{ count: bigint }>>(
              `SELECT COUNT(*)::bigint AS count FROM "${spec.table}" WHERE "tenant_id" = '${tenantMedId}'`,
            );
            return Number(rows[0].count);
          },
        );
        expect(
          countAfter,
          `Postcondition failed: Tenant B row count changed in ${spec.table}`,
        ).toBe(countBefore);
      }
    });

    it('resets transaction-local SET LOCAL context after transaction ends (zero pool leakage)', async () => {
      const countInside = await tenantService.withTenant(tenantNileId, (tx) =>
        tx.ticket.count(),
      );
      expect(countInside).toBe(12);

      // Immediately after transaction closes, bare query on same pool must see 0 rows
      const countOutside = await appPrisma.ticket.count();
      expect(countOutside).toBe(0);
    });

    it('preserves special fail-closed SELECT policies on tenant_memberships and workspace_invitations while enforcing tenant_id-only writes', async () => {
      const karim = await appPrisma.user.findUniqueOrThrow({
        where: { email: 'karim.elmasry@company.example' },
      });
      const noha = await appPrisma.user.findUniqueOrThrow({
        where: { email: 'noha.hassan@company.example' },
      });

      // Karim's user context sees his 3 memberships across ws-nile, ws-med, ws-msp — never Noha's
      const karimMemberships = await tenantService.withUserContext(
        karim.id,
        (tx) => tx.tenantMembership.findMany(),
      );
      expect(karimMemberships).toHaveLength(3);
      expect(karimMemberships.every((m) => m.userId === karim.id)).toBe(true);

      // Noha's user context sees only her 2 memberships (ws-nile, ws-msp)
      const nohaMemberships = await tenantService.withUserContext(
        noha.id,
        (tx) => tx.tenantMembership.findMany(),
      );
      expect(nohaMemberships).toHaveLength(2);
      expect(nohaMemberships.every((m) => m.userId === noha.id)).toBe(true);

      // User context alone CANNOT insert into tenant_memberships (writes require tenant_id context)
      const nileViewerRole = await tenantService.withTenant(
        tenantNileId,
        (tx) =>
          tx.role.findUniqueOrThrow({
            where: {
              tenantId_code: { tenantId: tenantNileId, code: 'viewer' },
            },
          }),
      );
      await expect(
        tenantService.withUserContext(karim.id, (tx) =>
          tx.tenantMembership.create({
            data: {
              tenantId: tenantNileId,
              userId: karim.id,
              roleId: nileViewerRole.id,
            },
          }),
        ),
      ).rejects.toThrow(/row-level security policy/);

      // Workspace invitation exact token_hash lookup isolation
      const tokenHash = createHash('sha256')
        .update('secret-invite-token-nile')
        .digest('hex');
      const wrongHash = createHash('sha256')
        .update('wrong-invite-token')
        .digest('hex');

      await tenantService.withTenant(tenantNileId, (tx) =>
        tx.workspaceInvitation.create({
          data: {
            tenantId: tenantNileId,
            email: 'new.invitee@company.example',
            roleId: nileViewerRole.id,
            tokenHash,
            expiresAt: new Date(Date.now() + 72 * 3600_000),
          },
        }),
      );

      const foundByExactHash = await tenantService.withInvitationTokenHash(
        tokenHash,
        (tx) => tx.workspaceInvitation.findMany(),
      );
      expect(foundByExactHash).toHaveLength(1);
      expect(foundByExactHash[0].email).toBe('new.invitee@company.example');

      const foundByWrongHash = await tenantService.withInvitationTokenHash(
        wrongHash,
        (tx) => tx.workspaceInvitation.findMany(),
      );
      expect(foundByWrongHash).toHaveLength(0);

      // Tenant B cannot see Tenant A's invitation
      const medInvitations = await tenantService.withTenant(tenantMedId, (tx) =>
        tx.workspaceInvitation.findMany({ where: { tokenHash } }),
      );
      expect(medInvitations).toHaveLength(0);
    });
  });

  // ==========================================================================
  // 4. Composite Foreign Keys & Domain CHECK Constraints
  // ==========================================================================
  describe('4. Composite cross-tenant FK rejection & domain CHECK constraints', () => {
    it('rejects creating a Tenant A ticket referencing a Tenant B location via composite FK', async () => {
      const medLocation = await tenantService.withTenant(tenantMedId, (tx) =>
        tx.location.findFirstOrThrow(),
      );

      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.ticket.create({
            data: {
              tenantId: tenantNileId,
              ticketCode: 'INC-9999',
              titleEn: 'Cross-tenant FK violation test',
              titleAr: 'اختبار مفتاح خارجي',
              descriptionEn: 'Should fail composite FK',
              descriptionAr: 'يجب أن يفشل',
              categoryEn: 'Security',
              categoryAr: 'الأمن',
              status: 'open',
              priority: 'high',
              requesterLabelEn: 'Test',
              requesterLabelAr: 'اختبار',
              departmentLabelEn: 'IT',
              departmentLabelAr: 'تقنية المعلومات',
              locationId: medLocation.id,
              assigneeLabelEn: 'Unassigned',
              assigneeLabelAr: 'غير مسند',
              slaTargetMinutes: 240,
              slaTargetLabel: '4h',
              slaDueAt: new Date(Date.now() + 240 * 60_000),
            },
          }),
        ),
      ).rejects.toThrow(
        /Foreign key constraint|tickets_tenant_id_location_id_fkey/,
      );
    });

    it('rejects negative inventory quantities and non-positive item request quantities via CHECK constraints', async () => {
      const nileInv = await tenantService.withTenant(tenantNileId, (tx) =>
        tx.inventoryItem.findFirstOrThrow(),
      );
      const nileLoc = await tenantService.withTenant(tenantNileId, (tx) =>
        tx.location.findFirstOrThrow(),
      );

      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.inventoryItem.update({
            where: { id: nileInv.id },
            data: { quantity: -1 },
          }),
        ),
      ).rejects.toThrow(/chk_inventory_items_quantity_nonneg/);

      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.itemRequest.create({
            data: {
              tenantId: tenantNileId,
              requestCode: 'PR-9999',
              itemNameEn: 'Invalid zero qty',
              itemNameAr: 'كمية صفرية غير صالحة',
              requesterLabelEn: 'Test',
              requesterLabelAr: 'اختبار',
              departmentLabelEn: 'IT',
              departmentLabelAr: 'تقنية المعلومات',
              quantity: 0,
              estimatedCostEgp: BigInt(1000),
              locationId: nileLoc.id,
            },
          }),
        ),
      ).rejects.toThrow(/chk_item_requests_quantity_positive/);
    });
  });

  // ==========================================================================
  // 5. Audit Logs & Inventory Ledger Immutability
  // ==========================================================================
  describe('5. Immutable audit_logs, platform_audit_logs & inventory_transactions', () => {
    it('allows INSERT/SELECT but rejects UPDATE and DELETE for both coredesk_app and coredesk_migrator', async () => {
      const auditRow = await tenantService.withTenant(tenantNileId, (tx) =>
        tx.auditLog.create({
          data: {
            tenantId: tenantNileId,
            action: 'TICKET_CREATED',
            entityType: 'ticket',
            entityId: 'INC-2481',
            afterData: { status: 'open' },
          },
        }),
      );

      const platRow = await appPrisma.platformAuditLog.create({
        data: {
          action: 'TENANT_PROVISIONED',
          targetType: 'tenant',
          targetId: tenantNileId,
          afterData: { slug: 'ws-nile' },
        },
      });

      const invTxRow = await tenantService.withTenant(tenantNileId, (tx) =>
        tx.inventoryTransaction.findFirstOrThrow(),
      );

      // Runtime role coredesk_app cannot UPDATE or DELETE any of the 3 immutable tables
      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.$executeRaw`UPDATE audit_logs SET action = 'FORGED' WHERE id = ${auditRow.id}::uuid`,
        ),
      ).rejects.toThrow(/permission denied|strictly immutable/);

      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.$executeRaw`DELETE FROM audit_logs WHERE id = ${auditRow.id}::uuid`,
        ),
      ).rejects.toThrow(/permission denied|strictly immutable/);

      await expect(
        appPrisma.$executeRaw`UPDATE platform_audit_logs SET action = 'FORGED' WHERE id = ${platRow.id}::uuid`,
      ).rejects.toThrow(/permission denied|strictly immutable/);

      await expect(
        tenantService.withTenant(tenantNileId, (tx) =>
          tx.$executeRaw`DELETE FROM inventory_transactions WHERE id = ${invTxRow.id}::uuid`,
        ),
      ).rejects.toThrow(/permission denied|strictly immutable/);

      // Even schema owner coredesk_migrator is blocked by statement-level DB triggers
      await expect(
        migratorPrisma.$executeRaw`UPDATE audit_logs SET action = 'FORGED' WHERE id = ${auditRow.id}::uuid`,
      ).rejects.toThrow(/strictly immutable/);

      await expect(
        migratorPrisma.$executeRaw`DELETE FROM platform_audit_logs WHERE id = ${platRow.id}::uuid`,
      ).rejects.toThrow(/strictly immutable/);

      await expect(
        migratorPrisma.$executeRaw`UPDATE inventory_transactions SET delta = 999 WHERE id = ${invTxRow.id}::uuid`,
      ).rejects.toThrow(/strictly immutable/);
    });
  });

  // ==========================================================================
  // 6. Atomic Per-Tenant Sequential Business Identifiers
  // ==========================================================================
  describe('6. Atomic per-tenant sequential business identifiers (tenant_sequences)', () => {
    it('allocates unique, gap-free, strictly increasing numbers under concurrent load isolated per tenant', async () => {
      const results = await Promise.all(
        Array.from({ length: 10 }, () =>
          tenantService.withTenant(tenantNileId, (tx) =>
            tenantService.nextSequence(tx, tenantNileId, 'ticket_inc'),
          ),
        ),
      );

      const sorted = results.map(Number).sort((a, b) => a - b);
      expect(sorted).toEqual([
        2482, 2483, 2484, 2485, 2486, 2487, 2488, 2489, 2490, 2491,
      ]);

      const medNext = await tenantService.withTenant(tenantMedId, (tx) =>
        tenantService.nextSequence(tx, tenantMedId, 'ticket_inc'),
      );
      expect(Number(medNext)).toBe(3105);
    });
  });

  // ==========================================================================
  // 7. NestJS 11 + Fastify 5 Docker Secrets (DATABASE_URL_FILE) & Async Logger
  // ==========================================================================
  describe('7. NestJS 11 + Fastify 5 runtime bootstrap with Docker Secrets & async Logger', () => {
    it('boots AppModule using ONLY DATABASE_URL_FILE (DATABASE_URL unset), applies validated LOG_LEVEL, and passes /health/live & /health/ready', async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coredesk-it-sec-'));
      const dbSecretFile = path.join(tmpDir, 'database_url');
      fs.writeFileSync(dbSecretFile, `${appUrl}\n`, 'utf8');

      const prevDatabaseUrl = process.env.DATABASE_URL;
      const prevDatabaseUrlFile = process.env.DATABASE_URL_FILE;
      const prevLogLevel = process.env.LOG_LEVEL;

      delete process.env.DATABASE_URL;
      process.env.DATABASE_URL_FILE = dbSecretFile;
      process.env.LOG_LEVEL = 'warn';

      try {
        vi.resetModules();
        const { AppModule } = await import('../../src/app.module');
        const app = await NestFactory.create<NestFastifyApplication>(
          AppModule,
          new FastifyAdapter(),
          { logger: false, abortOnError: false },
        );
        app.setGlobalPrefix('api/v1', {
          exclude: [
            { path: 'health/live', method: RequestMethod.GET },
            { path: 'health/ready', method: RequestMethod.GET },
          ],
        });
        await app.init();
        await app.getHttpAdapter().getInstance().ready();

        try {
          const configService = app.get<ConfigService<EnvConfig, true>>(
            ConfigService,
          );
          expect(configService.get('DATABASE_URL', { infer: true })).toBe(
            appUrl,
          );
          expect(configService.get('LOG_LEVEL', { infer: true })).toBe('warn');

          const pinoLogger = await app.resolve(PinoLogger);
          expect(pinoLogger.logger.level).toBe('warn');

          const liveRes = await app.inject({
            method: 'GET',
            url: '/health/live',
          });
          expect(liveRes.statusCode).toBe(200);
          expect(liveRes.json()).toMatchObject({ status: 'ok' });

          const readyRes = await app.inject({
            method: 'GET',
            url: '/health/ready',
          });
          expect(readyRes.statusCode).toBe(200);
          expect(readyRes.json()).toMatchObject({
            status: 'ready',
            checks: { database: 'up' },
          });
        } finally {
          await app.close();
        }
      } finally {
        if (prevDatabaseUrl !== undefined) {
          process.env.DATABASE_URL = prevDatabaseUrl;
        } else {
          delete process.env.DATABASE_URL;
        }
        if (prevDatabaseUrlFile !== undefined) {
          process.env.DATABASE_URL_FILE = prevDatabaseUrlFile;
        } else {
          delete process.env.DATABASE_URL_FILE;
        }
        if (prevLogLevel !== undefined) {
          process.env.LOG_LEVEL = prevLogLevel;
        } else {
          delete process.env.LOG_LEVEL;
        }
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });
});

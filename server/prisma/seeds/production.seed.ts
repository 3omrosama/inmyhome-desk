import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PERMISSIONS_CATALOG } from './permissions.catalog';

/**
 * Production initialization seed.
 *
 * STRICT INVARIANT:
 * - Idempotently upserts ONLY the canonical global permissions catalog.
 * - Creates ZERO tenants, ZERO users, ZERO credentials, and ZERO demo records.
 * - Safe to run repeatedly in production after `prisma migrate deploy`.
 */
export async function seedProduction(prisma: PrismaClient): Promise<{
  permissionsCount: number;
}> {
  for (const perm of PERMISSIONS_CATALOG) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: {
        resource: perm.resource,
        action: perm.action,
        description: perm.description,
      },
      create: {
        code: perm.code,
        resource: perm.resource,
        action: perm.action,
        description: perm.description,
      },
    });
  }

  return { permissionsCount: PERMISSIONS_CATALOG.length };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedProduction(prisma)
    .then(({ permissionsCount }) => {
      // eslint-disable-next-line no-console
      console.log(
        `[production.seed] Completed cleanly: ${permissionsCount} canonical permissions ensured (0 demo tenants/users created).`,
      );
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[production.seed] Failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

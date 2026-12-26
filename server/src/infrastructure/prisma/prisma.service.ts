import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { EnvConfig, loadEnv } from '../../config/env';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidUuid(value: string, label: string): string {
  if (!UUID_REGEX.test(value)) {
    throw new Error(`Invalid UUID for ${label}`);
  }
  return value.toLowerCase();
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    @Optional()
    @Inject(ConfigService)
    configService?: ConfigService<EnvConfig>,
  ) {
    const databaseUrl =
      configService?.get('DATABASE_URL', { infer: true }) ??
      loadEnv().DATABASE_URL;
    const nodeEnv =
      configService?.get('NODE_ENV', { infer: true }) ?? process.env.NODE_ENV;

    super({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
      log: nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

/**
 * Enforces transaction-local PostgreSQL Row-Level Security (RLS) context
 * using SET LOCAL (set_config(..., true)), which is automatically reset on
 * commit/rollback so pooled connections can never bleed tenant context.
 *
 * The runtime DB role (coredesk_app) MUST have NOBYPASSRLS.
 */
@Injectable()
export class PrismaTenantService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async withTenant<T>(
    tenantId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
    options?: {
      isolationLevel?: Prisma.TransactionIsolationLevel;
      maxWait?: number;
      timeout?: number;
    },
  ): Promise<T> {
    const safeTenantId = assertValidUuid(tenantId, 'tenantId');

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${safeTenantId}, true)`;
      return fn(tx);
    }, options);
  }

  /**
   * Sets transaction-local app.current_user_id ONLY for reading a user's own
   * workspace memberships (e.g. GET /workspaces or TenantContextGuard).
   * Does not grant write access to tenant tables.
   */
  async withUserContext<T>(
    userId: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const safeUserId = assertValidUuid(userId, 'userId');

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${safeUserId}, true)`;
      return fn(tx);
    });
  }

  /**
   * Sets transaction-local app.invitation_token_hash ONLY for looking up
   * a single workspace invitation by its SHA-256 token hash.
   */
  async withInvitationTokenHash<T>(
    tokenHash: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const cleanHash = tokenHash.trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(cleanHash)) {
      throw new Error('Invalid SHA-256 invitation token hash');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.invitation_token_hash', ${cleanHash}, true)`;
      return fn(tx);
    });
  }

  /**
   * Atomically allocates the next sequential business identifier for a tenant
   * inside an active tenant-scoped transaction.
   */
  async nextSequence(
    tx: Prisma.TransactionClient,
    tenantId: string,
    seqKey: string,
    initialValue = 1,
  ): Promise<bigint> {
    const safeTenantId = assertValidUuid(tenantId, 'tenantId');
    const cleanKey = seqKey.trim();
    if (!cleanKey || cleanKey.length > 64) {
      throw new Error('Invalid sequence key');
    }

    const rows = await tx.$queryRaw<Array<{ current_value: bigint }>>`
      INSERT INTO tenant_sequences (tenant_id, seq_key, current_value)
      VALUES (${safeTenantId}::uuid, ${cleanKey}, ${BigInt(initialValue)})
      ON CONFLICT (tenant_id, seq_key)
      DO UPDATE SET current_value = tenant_sequences.current_value + 1
      RETURNING current_value
    `;

    return rows[0].current_value;
  }
}

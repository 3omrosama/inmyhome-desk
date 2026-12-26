import fs from 'node:fs';
import { z } from 'zod';

/**
 * Resolves a secret or configuration value from either process.env[key]
 * or a Docker Secrets file pointed to by process.env[`${key}_FILE`].
 */
function readEnvOrFile(env: NodeJS.ProcessEnv, key: string): string | undefined {
  const filePath = env[`${key}_FILE`];
  if (filePath && filePath.trim().length > 0) {
    return fs.readFileSync(filePath.trim(), 'utf8').trim();
  }
  return env[key];
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().optional(),
  MINIO_ENDPOINT: z.string().optional(),
  MINIO_ACCESS_KEY: z.string().optional(),
  MINIO_SECRET_KEY: z.string().optional(),
  MINIO_BUCKET_AVATARS: z.string().default('coredesk-avatars'),
  MINIO_BUCKET_ATTACHMENTS: z.string().default('coredesk-attachments'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function loadEnv(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const merged: Record<string, string | undefined> = {
    NODE_ENV: rawEnv.NODE_ENV,
    HOST: rawEnv.HOST,
    PORT: rawEnv.PORT,
    LOG_LEVEL: rawEnv.LOG_LEVEL,
    CORS_ORIGINS: rawEnv.CORS_ORIGINS,
    DATABASE_URL: readEnvOrFile(rawEnv, 'DATABASE_URL'),
    REDIS_URL: readEnvOrFile(rawEnv, 'REDIS_URL'),
    MINIO_ENDPOINT: rawEnv.MINIO_ENDPOINT,
    MINIO_ACCESS_KEY: readEnvOrFile(rawEnv, 'MINIO_ACCESS_KEY'),
    MINIO_SECRET_KEY: readEnvOrFile(rawEnv, 'MINIO_SECRET_KEY'),
    MINIO_BUCKET_AVATARS: rawEnv.MINIO_BUCKET_AVATARS,
    MINIO_BUCKET_ATTACHMENTS: rawEnv.MINIO_BUCKET_ATTACHMENTS,
  };

  return envSchema.parse(merged);
}

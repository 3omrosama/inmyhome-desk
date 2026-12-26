import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env';

describe('loadEnv (Zod v4 + Docker Secrets *_FILE)', () => {
  it('loads configuration from environment variables with defaults', () => {
    const cfg = loadEnv({
      DATABASE_URL: 'postgresql://coredesk_app:pw@localhost:5432/coredesk',
    });

    expect(cfg.NODE_ENV).toBe('development');
    expect(cfg.PORT).toBe(4000);
    expect(cfg.HOST).toBe('0.0.0.0');
    expect(cfg.LOG_LEVEL).toBe('info');
    expect(cfg.DATABASE_URL).toBe(
      'postgresql://coredesk_app:pw@localhost:5432/coredesk',
    );
    expect(cfg.MINIO_BUCKET_AVATARS).toBe('coredesk-avatars');
    expect(cfg.MINIO_BUCKET_ATTACHMENTS).toBe('coredesk-attachments');
  });

  it('resolves DATABASE_URL_FILE and other *_FILE secrets when plain env vars are absent', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coredesk-secret-'));
    const dbFile = path.join(tmpDir, 'db_url');
    const redisFile = path.join(tmpDir, 'redis_url');
    const minioSecretFile = path.join(tmpDir, 'minio_secret');

    fs.writeFileSync(
      dbFile,
      'postgresql://coredesk_app:secret_only@postgres:5432/coredesk\n',
      'utf8',
    );
    fs.writeFileSync(redisFile, 'redis://:redis_secret@redis:6379/0\n', 'utf8');
    fs.writeFileSync(minioSecretFile, 'minio_super_secret\n', 'utf8');

    try {
      const cfg = loadEnv({
        DATABASE_URL_FILE: dbFile,
        REDIS_URL_FILE: redisFile,
        MINIO_SECRET_KEY_FILE: minioSecretFile,
        NODE_ENV: 'production',
        LOG_LEVEL: 'warn',
        PORT: '4100',
      });

      expect(cfg.DATABASE_URL).toBe(
        'postgresql://coredesk_app:secret_only@postgres:5432/coredesk',
      );
      expect(cfg.REDIS_URL).toBe('redis://:redis_secret@redis:6379/0');
      expect(cfg.MINIO_SECRET_KEY).toBe('minio_super_secret');
      expect(cfg.NODE_ENV).toBe('production');
      expect(cfg.LOG_LEVEL).toBe('warn');
      expect(cfg.PORT).toBe(4100);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('prefers Docker Secrets *_FILE over plain env values', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coredesk-secret-'));
    const secretFile = path.join(tmpDir, 'db_url');
    fs.writeFileSync(
      secretFile,
      'postgresql://coredesk_app:from_secret_file@postgres:5432/coredesk\n',
      'utf8',
    );

    try {
      const cfg = loadEnv({
        DATABASE_URL: 'postgresql://fallback@localhost:5432/coredesk',
        DATABASE_URL_FILE: secretFile,
      });

      expect(cfg.DATABASE_URL).toBe(
        'postgresql://coredesk_app:from_secret_file@postgres:5432/coredesk',
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('fails loudly when DATABASE_URL_FILE does not exist or is empty', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coredesk-secret-'));
    const emptyFile = path.join(tmpDir, 'empty_db_url');
    fs.writeFileSync(emptyFile, '   \n', 'utf8');

    try {
      expect(() =>
        loadEnv({ DATABASE_URL_FILE: path.join(tmpDir, 'missing_secret') }),
      ).toThrow(/ENOENT/);

      expect(() => loadEnv({ DATABASE_URL_FILE: emptyFile })).toThrow();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects missing DATABASE_URL and invalid LOG_LEVEL', () => {
    expect(() => loadEnv({})).toThrow();
    expect(() =>
      loadEnv({
        DATABASE_URL: 'postgresql://coredesk_app:pw@localhost:5432/coredesk',
        LOG_LEVEL: 'verbose_invalid',
      }),
    ).toThrow();
  });
});

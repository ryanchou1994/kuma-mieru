import 'server-only';

import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function ensureParentDirectory(filePath: string) {
  const directory = dirname(filePath);

  if (!existsSync(directory)) {
    mkdirSync(directory, { recursive: true });
  }
}

function resolveDatabaseUrl(url: string | undefined) {
  const value = url ?? 'file:./data/kuma.db';

  if (!value.startsWith('file:')) {
    return value;
  }

  const relativePath = value.slice('file:'.length);

  if (relativePath.startsWith('./') || relativePath.startsWith('../')) {
    const absolutePath = resolve(process.cwd(), relativePath);
    ensureParentDirectory(absolutePath);
    return `file:${absolutePath}`;
  }

  return value;
}

const resolvedUrl = resolveDatabaseUrl(process.env.DATABASE_URL);

if (resolvedUrl !== process.env.DATABASE_URL) {
  process.env.DATABASE_URL = resolvedUrl;
}

function createClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db;
}

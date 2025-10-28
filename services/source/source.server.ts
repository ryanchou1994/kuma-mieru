import type { Source } from '@prisma/client';

import { prisma } from '@/services/db.server';
import type { SourceCreateInput, SourceUpdateInput } from '@/services/source/schema';

let ensureSourceTablePromise: Promise<void> | null = null;

async function ensureSourceTable() {
  if (ensureSourceTablePromise) {
    return ensureSourceTablePromise;
  }

  const isLikelySQLite = !process.env.DATABASE_URL ||
    process.env.DATABASE_URL.startsWith('file:') ||
    process.env.DATABASE_URL.startsWith('sqlite:');

  if (!isLikelySQLite) {
    ensureSourceTablePromise = Promise.resolve();
    return ensureSourceTablePromise;
  }

  ensureSourceTablePromise = (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Source" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "slug" TEXT NOT NULL,
        "statusPageUrl" TEXT NOT NULL,
        "isActive" INTEGER NOT NULL DEFAULT 1,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(
      'CREATE UNIQUE INDEX IF NOT EXISTS "Source_slug_key" ON "Source"("slug");',
    );
  })();

  return ensureSourceTablePromise;
}

export async function listSources(): Promise<Source[]> {
  await ensureSourceTable();

  return prisma.source.findMany({
    orderBy: {
      createdAt: 'asc',
    },
  });
}

export async function createSource(data: SourceCreateInput): Promise<Source> {
  await ensureSourceTable();

  return prisma.source.create({
    data,
  });
}

export async function getSourceById(id: string): Promise<Source | null> {
  await ensureSourceTable();

  return prisma.source.findUnique({
    where: { id },
  });
}

export async function updateSource(id: string, data: SourceUpdateInput): Promise<Source> {
  await ensureSourceTable();

  return prisma.source.update({
    where: { id },
    data,
  });
}

export async function deleteSource(id: string): Promise<Source> {
  await ensureSourceTable();

  return prisma.source.delete({
    where: { id },
  });
}

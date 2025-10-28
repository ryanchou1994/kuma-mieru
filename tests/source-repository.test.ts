import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { SourceCreateInput } from '@/services/source/schema';

const testDatabasePath = join(process.cwd(), 'prisma', 'test.db');

process.env.DATABASE_URL ??= pathToFileURL(testDatabasePath).href;

const { prisma } = await import('@/services/db.server');
const {
  createSource,
  deleteSource,
  getSourceById,
  listSources,
  updateSource,
} = await import('@/services/source/source.server');

beforeAll(async () => {
  if (existsSync(testDatabasePath)) {
    rmSync(testDatabasePath);
  }

  await listSources();
  await prisma.source.deleteMany();
});

beforeEach(async () => {
  await prisma.source.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();

  if (existsSync(testDatabasePath)) {
    rmSync(testDatabasePath);
  }
});

describe('source repository', () => {
  const baseInput: SourceCreateInput = {
    name: 'Primary Source',
    slug: 'primary-source',
    statusPageUrl: 'https://status.example.com',
    isActive: true,
  };

  test('creates and lists sources', async () => {
    await createSource(baseInput);

    const sources = await listSources();
    expect(sources.length).toBe(1);
    expect(sources[0]).toMatchObject({
      name: baseInput.name,
      slug: baseInput.slug,
      statusPageUrl: baseInput.statusPageUrl,
      isActive: baseInput.isActive,
    });
  });

  test('retrieves a source by id', async () => {
    const created = await createSource(baseInput);

    const found = await getSourceById(created.id);
    expect(found?.id).toBe(created.id);
  });

  test('returns null when source is missing', async () => {
    const found = await getSourceById('missing-id');
    expect(found).toBeNull();
  });

  test('updates a source and touches updatedAt', async () => {
    const created = await createSource(baseInput);

    const updated = await updateSource(created.id, {
      name: 'Updated Name',
      isActive: false,
    });

    expect(updated.name).toBe('Updated Name');
    expect(updated.isActive).toBe(false);
    expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(created.updatedAt.getTime());
  });

  test('deletes a source', async () => {
    const created = await createSource(baseInput);

    const removed = await deleteSource(created.id);
    expect(removed.id).toBe(created.id);

    const remaining = await listSources();
    expect(remaining.length).toBe(0);
  });

  test('enforces slug uniqueness', async () => {
    await createSource(baseInput);

    await expect(
      createSource({ ...baseInput, name: 'Duplicate Source' })
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});

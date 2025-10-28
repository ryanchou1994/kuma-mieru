import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const DEFAULT_SOURCE_SLUG = 'default';

interface SeedSourceInput {
  name: string;
  slug: string;
  statusPageUrl: string | null;
}

function sanitizeBaseUrl(value?: string | null) {
  return value?.replace(/\/?$/, '') ?? null;
}

async function resolveDefaultSource(): Promise<SeedSourceInput> {
  let name = 'Default Source';
  let statusPageUrl: string | null = null;
  let baseUrl = sanitizeBaseUrl(process.env.UPTIME_KUMA_BASE_URL);
  let pageId = process.env.PAGE_ID ?? null;

  try {
    const module = await import('../config/api');
    const { apiConfig } = module;
    name = apiConfig.siteMeta?.title ?? name;
    statusPageUrl = apiConfig.htmlEndpoint;
    baseUrl = sanitizeBaseUrl(apiConfig.baseUrl);
    pageId = apiConfig.pageId;
  } catch (error) {
    console.warn(
      '[prisma][seed] Falling back to environment variables for default source.',
      error instanceof Error ? error.message : error,
    );
  }

  if (!statusPageUrl && baseUrl && pageId) {
    statusPageUrl = `${baseUrl}/status/${pageId}`;
  }

  return {
    name,
    slug: DEFAULT_SOURCE_SLUG,
    statusPageUrl,
  };
}

async function main() {
  const { name, slug, statusPageUrl } = await resolveDefaultSource();

  if (!statusPageUrl) {
    console.warn('[prisma][seed] Skipped seeding default source. Missing status page URL.');
    return;
  }

  await prisma.source.upsert({
    where: { slug },
    update: {
      name,
      statusPageUrl,
      isActive: true,
    },
    create: {
      name,
      slug,
      statusPageUrl,
      isActive: true,
    },
  });

  console.log(`[prisma][seed] Ensured Source with slug "${slug}" (${statusPageUrl}).`);
}

main()
  .catch((error) => {
    console.error('[prisma][seed] Failed to seed database.', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { createApiResponse } from '@/app/lib/api-utils';
import { db } from '@/lib/db';

export async function GET(_request: Request, context: { params: { slug: string } }) {
  return createApiResponse(async () => {
    const slug = decodeURIComponent(context.params.slug || '').trim();

    if (!slug) {
      throw new Error('Slug is required');
    }

    const source = await db.source.findUnique({
      where: { slug },
    });

    return {
      slug,
      found: Boolean(source),
      source,
    };
  });
}

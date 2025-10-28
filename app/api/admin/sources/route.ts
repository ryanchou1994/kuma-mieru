import { Prisma } from '@prisma/client';

import { sourceCreateSchema } from '@/services/source/schema';
import { createSource, listSources } from '@/services/source/source.server';

import { formatZodError, respondError, respondSuccess, toSourceDto } from './helpers';

export async function GET() {
  try {
    const sources = await listSources();
    return respondSuccess(sources.map(toSourceDto));
  } catch (error) {
    console.error('Failed to list sources', error);
    return respondError('Failed to list sources.', 500);
  }
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch (error) {
    console.error('Invalid JSON payload', error);
    return respondError('Invalid JSON payload.', 400);
  }

  const parseResult = sourceCreateSchema.safeParse(payload);

  if (!parseResult.success) {
    return respondError(formatZodError(parseResult.error), 400);
  }

  try {
    const source = await createSource(parseResult.data);
    return respondSuccess(toSourceDto(source), 201);
  } catch (error) {
    console.error('Failed to create source', error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return respondError('A source with this slug already exists.', 409);
    }

    return respondError('Failed to create source.', 500);
  }
}

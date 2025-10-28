import { Prisma } from '@prisma/client';

import { sourceUpdateSchema } from '@/services/source/schema';
import { deleteSource, getSourceById, updateSource } from '@/services/source/source.server';

import { formatZodError, respondError, respondSuccess, toSourceDto } from '../helpers';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!id) {
    return respondError('Source identifier is required.', 400);
  }

  try {
    const source = await getSourceById(id);

    if (!source) {
      return respondError('Source not found.', 404);
    }

    return respondSuccess(toSourceDto(source));
  } catch (error) {
    console.error('Failed to read source', error);
    return respondError('Failed to read source.', 500);
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!id) {
    return respondError('Source identifier is required.', 400);
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch (error) {
    console.error('Invalid JSON payload', error);
    return respondError('Invalid JSON payload.', 400);
  }

  const parseResult = sourceUpdateSchema.safeParse(payload);

  if (!parseResult.success) {
    return respondError(formatZodError(parseResult.error), 400);
  }

  try {
    const source = await updateSource(id, parseResult.data);
    return respondSuccess(toSourceDto(source));
  } catch (error) {
    console.error('Failed to update source', error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return respondError('A source with this slug already exists.', 409);
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return respondError('Source not found.', 404);
    }

    return respondError('Failed to update source.', 500);
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!id) {
    return respondError('Source identifier is required.', 400);
  }

  try {
    const source = await deleteSource(id);
    return respondSuccess(toSourceDto(source));
  } catch (error) {
    console.error('Failed to delete source', error);

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return respondError('Source not found.', 404);
    }

    return respondError('Failed to delete source.', 500);
  }
}

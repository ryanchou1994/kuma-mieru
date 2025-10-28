import type { Source } from '@prisma/client';
import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';

export interface SourceDto {
  id: string;
  name: string;
  slug: string;
  statusPageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toSourceDto(source: Source): SourceDto {
  return {
    id: source.id,
    name: source.name,
    slug: source.slug,
    statusPageUrl: source.statusPageUrl,
    isActive: source.isActive,
    createdAt: source.createdAt.toISOString(),
    updatedAt: source.updatedAt.toISOString(),
  };
}

export function respondSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      timestamp: Date.now(),
    },
    {
      status,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      },
    },
  );
}

export function respondError(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      timestamp: Date.now(),
    },
    { status },
  );
}

export function formatZodError(error: ZodError) {
  return error.errors
    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
    .join('; ');
}

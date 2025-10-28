import { describe, expect, test } from 'bun:test';

import { sourceCreateSchema, sourceUpdateSchema } from '@/services/source/schema';

describe('sourceCreateSchema', () => {
  test('accepts a valid payload', () => {
    const payload = {
      name: 'Example Source',
      slug: 'example-source',
      statusPageUrl: 'https://status.example.com',
      isActive: true,
    };

    expect(() => sourceCreateSchema.parse(payload)).not.toThrow();
  });

  test('rejects invalid slug format', () => {
    const payload = {
      name: 'Example Source',
      slug: 'Invalid Slug!',
      statusPageUrl: 'https://status.example.com',
      isActive: true,
    };

    const result = sourceCreateSchema.safeParse(payload);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Slug');
    }
  });

  test('rejects payloads with empty name', () => {
    const payload = {
      name: '',
      slug: 'example-source',
      statusPageUrl: 'https://status.example.com',
      isActive: true,
    };

    const result = sourceCreateSchema.safeParse(payload);

    expect(result.success).toBe(false);
  });
});

describe('sourceUpdateSchema', () => {
  test('accepts partial updates', () => {
    const payload = {
      name: 'Updated Name',
    };

    expect(() => sourceUpdateSchema.parse(payload)).not.toThrow();
  });

  test('rejects empty updates', () => {
    const result = sourceUpdateSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('At least one field');
    }
  });

  test('enforces slug format on updates', () => {
    const result = sourceUpdateSchema.safeParse({ slug: 'INVALID' });

    expect(result.success).toBe(false);
  });
});

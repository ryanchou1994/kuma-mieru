import { z } from 'zod';

const slugRegex = /^[a-z0-9-]{1,48}$/;

const baseSourceSchema = z
  .object({
    name: z.string().min(1).max(64),
    slug: z
      .string()
      .regex(slugRegex, 'Slug must be lowercase letters, numbers, or hyphens (1-48 characters).'),
    statusPageUrl: z.string().url(),
    isActive: z.boolean(),
  })
  .strict();

export const sourceCreateSchema = baseSourceSchema;

export const sourceUpdateSchema = baseSourceSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export type SourceCreateInput = z.infer<typeof sourceCreateSchema>;
export type SourceUpdateInput = z.infer<typeof sourceUpdateSchema>;

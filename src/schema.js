/**
 * src/schema.js — Zod schema definition for validated records.
 *
 * Enforces the required shape and types of a clean book record.
 */

import { z } from 'zod';

export const bookSchema = z.object({
  title: z.string().min(1),
  product_url: z.string().url().startsWith('https://'),
  price_text: z.string(),
  price_gbp: z.number().positive(),
  availability_text: z.string(),
  rating_text: z.string(),
  rating: z.number().int().min(1).max(5),
  description: z.string().nullable(),
  source_page: z.string().url(),
  fetched_at: z.string().datetime(),
});

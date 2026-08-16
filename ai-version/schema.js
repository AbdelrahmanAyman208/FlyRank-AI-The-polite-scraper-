import { z } from 'zod';

export const bookSchema = z.object({
  title: z.string(),
  product_url: z.string().url(),
  price_text: z.string(),
  price_gbp: z.number(),
  availability_text: z.string(),
  rating_text: z.string(),
  rating: z.number().int(),
  description: z.string().nullable(),
  source_page: z.string().url(),
  fetched_at: z.string()
});

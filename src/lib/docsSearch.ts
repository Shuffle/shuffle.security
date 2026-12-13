import { z } from 'zod';

export const docsSearchSchema = z.object({
  q: z.string().default('').catch(''),
});

export function docsSearchHref(query: string): string {
  const term = query.trim();
  return term ? `/docs?q=${encodeURIComponent(term)}` : '/docs';
}
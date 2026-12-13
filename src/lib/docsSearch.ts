import { z } from 'zod';

export const docsSearchSchema = z.object({
  // Optional, never defaulted: a default would add a blank `q=` to every link to the documentation.
  q: z.string().optional().catch(undefined),
});

export function docsSearchHref(query: string): string {
  const term = query.trim();
  return term ? `/docs?q=${encodeURIComponent(term)}` : '/docs';
}
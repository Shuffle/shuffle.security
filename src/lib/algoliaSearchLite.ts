/**
 * Search-only stand-in for the `algoliasearch` package (aliased in vite.config.ts).
 *
 * The full package bundles the ingestion, analytics, recommend and monitoring
 * clients, none of which this app calls. Every use here is `searchSingleIndex`
 * or `search`, so the lite client plus this one helper keeps the same calls
 * working at a fraction of the download.
 */
import { liteClient } from 'algoliasearch/lite';

type LiteClient = ReturnType<typeof liteClient>;
type LiteOptions = Parameters<typeof liteClient>[2];
type RequestOptions = Parameters<LiteClient['search']>[1];

export interface SearchSingleIndexArgs {
  indexName: string;
  searchParams?: Record<string, unknown>;
}

export const algoliasearch = (appId: string, apiKey: string, options?: LiteOptions) => {
  const client = liteClient(appId, apiKey, options);
  return Object.assign(client, {
    searchSingleIndex: async ({ indexName, searchParams }: SearchSingleIndexArgs, requestOptions?: RequestOptions) => {
      const response = await client.search(
        { requests: [{ indexName, ...(searchParams ?? {}) }] } as Parameters<LiteClient['search']>[0],
        requestOptions,
      );
      return response.results[0];
    },
  });
};

export type SearchClient = ReturnType<typeof algoliasearch>;

export default algoliasearch;

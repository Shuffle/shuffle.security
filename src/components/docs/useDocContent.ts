import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { algoliasearch } from 'algoliasearch';
import {
  resolveDocName,
  fetchDocsList,
  fetchDocsJson,
  docSlug,
  getInitialDocsList,
  readStoredDocMarkdown,
  writeStoredDocMarkdown,
  removeStoredDocMarkdown,
} from '@/components/docs/remoteDocs';
import { extractHeadings, stripInContentToc, extractDocTitleAndBody, type TocHeading } from './tocUtils';

export interface Contributor {
  name?: string;
  url?: string;
  image?: string;
}

export interface RemoteDocMeta {
  name?: string;
  contributors?: Contributor[];
  read_time?: number;
  edited?: string;
  link?: string;
}

export interface DocSuggestion {
  path: string;
  label: string;
  snippet?: string;
}

interface DocsHit {
  title?: string;
  filename?: string;
  data?: string;
  urlpath?: string;
}

const docsSearchClient = algoliasearch('JNSS5CFDZZ', '33e4e3564f4f060e96e0531957bed552');

const isMissingDocBody = (markdown: string) => {
  const trimmed = markdown.trim();
  if (trimmed.length > 200) return false;
  return /^(404\s*:?\s*not\s*found|not\s*found|400\s*:\s*.*|no\s*such\s*file.*)$/i.test(trimmed);
};

const docsQuery = (folder?: string, resetCache = false) => {
  const params = new URLSearchParams();
  if (folder) params.set('folder', folder);
  if (resetCache) params.set('resetCache', 'true');
  const query = params.toString();
  return query ? `?${query}` : '';
};

const docContentCache = new Map<string, { markdown: string; meta: RemoteDocMeta | null }>();
const docContentInflight = new Map<string, Promise<{ markdown: string; meta: RemoteDocMeta | null } | null>>();

/**
 * Synchronously resolve any cached doc content from memory or localStorage
 * so client-side doc transitions can render immediately without a loading skeleton flash.
 */
export const getCachedRemoteDoc = (
  slug: string,
  folder?: string,
): { markdown: string; meta: RemoteDocMeta | null; fromSessionMemory: boolean } | null => {
  if (!slug) return null;
  const targetSlug = (slug === 'index' && (!folder || folder === 'docs')) ? 'getting-started' : slug;
  const cleanSlug = targetSlug.toLowerCase().replace(/_+/g, '-');
  const folderPrefix = folder || 'docs';
  const cacheKey = `${folderPrefix}:${cleanSlug}`;

  const inMemory = docContentCache.get(cacheKey);
  if (inMemory) {
    return { ...inMemory, fromSessionMemory: true };
  }

  const stored =
    readStoredDocMarkdown(cacheKey) ||
    readStoredDocMarkdown(`${folderPrefix}:${cleanSlug.replace(/-/g, '_')}`) ||
    readStoredDocMarkdown(`${folderPrefix}:${targetSlug.toLowerCase()}`);

  if (stored && !isMissingDocBody(stored)) {
    const initialList = getInitialDocsList(folder);
    const matchedMeta = initialList.find((d) => docSlug(d.name) === cleanSlug) ?? null;
    return {
      markdown: stored,
      meta: matchedMeta,
      fromSessionMemory: false,
    };
  }

  return null;
};

export const fetchRemoteDoc = async (
  slug: string,
  resetCache = false,
  folder?: string,
  signal?: AbortSignal,
): Promise<{ markdown: string; meta: RemoteDocMeta | null } | null> => {
  const cleanSlug = (slug || '').toLowerCase().replace(/_+/g, '-');
  const folderPrefix = folder || 'docs';
  const cacheKey = `${folderPrefix}:${cleanSlug}`;

  if (resetCache) {
    docContentCache.delete(cacheKey);
    docContentInflight.delete(cacheKey);
    removeStoredDocMarkdown(cacheKey);
    removeStoredDocMarkdown(`${folderPrefix}:${cleanSlug.replace(/-/g, '_')}`);
  } else {
    const cached = docContentCache.get(cacheKey);
    if (cached) return cached;
    const inflight = docContentInflight.get(cacheKey);
    if (inflight) {
      const shared = await inflight;
      return signal?.aborted ? null : shared;
    }
  }

  // The shared request must not use one caller's signal: if that caller aborts
  // (route remount), every other caller awaiting the same promise would get null.
  const run = (async () => {
    try {
      const exact = await resolveDocName(cleanSlug, resetCache, folder);
      const candidates = Array.from(
        new Set([exact, cleanSlug, slug, slug.replace(/-/g, '_')].filter(Boolean) as string[]),
      );
      for (const name of candidates) {
        try {
          const data = await fetchDocsJson(
            `/api/v1/docs/${encodeURIComponent(name)}${docsQuery(folder, resetCache)}`,
          );
          if (data?.success && typeof data.reason === 'string' && data.reason.trim().length > 0) {
            if (isMissingDocBody(data.reason)) continue;
            const initialList = getInitialDocsList(folder);
            const fallbackMeta = initialList.find(
              (d) => docSlug(d.name) === cleanSlug || d.name.toLowerCase() === name.toLowerCase(),
            );
            const rawMeta = (data.meta as RemoteDocMeta) ?? null;
            const mergedMeta: RemoteDocMeta | null = fallbackMeta
              ? {
                  ...fallbackMeta,
                  ...rawMeta,
                  contributors: rawMeta?.contributors?.length
                    ? rawMeta.contributors
                    : fallbackMeta.contributors,
                  link: rawMeta?.link || fallbackMeta.link,
                }
              : rawMeta;
            const result = { markdown: data.reason, meta: mergedMeta };
            docContentCache.set(cacheKey, result);
            writeStoredDocMarkdown(cacheKey, data.reason);
            if (exact && exact.toLowerCase() !== cleanSlug) {
              const exactKey = `${folderPrefix}:${exact.toLowerCase()}`;
              docContentCache.set(exactKey, result);
              writeStoredDocMarkdown(exactKey, data.reason);
            }
            return result;
          }
        } catch {
          // Try next candidate
        }
      }
      return null;
    } finally {
      docContentInflight.delete(cacheKey);
    }
  })();

  docContentInflight.set(cacheKey, run);
  const result = await run;
  return signal?.aborted ? null : result;
};

export interface UseDocContentOptions {
  slug: string;
  folder?: string;
  basePath?: string;
  initialContent?: string | null;
  initialMeta?: RemoteDocMeta | null;
}

export interface UseDocContentResult {
  title: string | null;
  content: string;
  meta: RemoteDocMeta | null;
  headings: TocHeading[];
  loading: boolean;
  resetting: boolean;
  error: string | null;
  suggestions: DocSuggestion[];
  suggestLoading: boolean;
  handleResetCache: () => Promise<void>;
  reload: () => Promise<void>;
}

export const useDocContent = ({
  slug,
  folder,
  basePath = '/docs',
  initialContent = null,
  initialMeta = null,
}: UseDocContentOptions): UseDocContentResult => {
  // Clean and extract title from initial SSR markdown or synchronous cache if available
  const initialProcessed = useMemo(() => {
    const rawMarkdown = initialContent || getCachedRemoteDoc(slug, folder)?.markdown || '';
    if (!rawMarkdown) return { title: null, content: '', hasCached: false };
    const stripped = stripInContentToc(rawMarkdown);
    return { ...extractDocTitleAndBody(stripped), hasCached: true };
  }, [initialContent, slug, folder]);

  const [title, setTitle] = useState<string | null>(initialProcessed.title);
  const [content, setContent] = useState<string>(initialProcessed.content);
  const [meta, setMeta] = useState<RemoteDocMeta | null>(
    () => initialMeta ?? getCachedRemoteDoc(slug, folder)?.meta ?? null,
  );
  const [loading, setLoading] = useState(!initialProcessed.hasCached);
  const ssrSlugRef = useRef<string | null>(initialContent ? slug : null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeSlugRef = useRef<string>(slug);
  const requestIdRef = useRef<number>(0);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<DocSuggestion[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);

  // Switching to another page clears the previous article in the same render, so the
  // new address and its loading state show at once instead of the old article being
  // drawn again under the new address. The new article then arrives as a transition.
  const docKey = `${folder || 'docs'}:${slug}`;
  const [renderedDocKey, setRenderedDocKey] = useState(docKey);
  if (renderedDocKey !== docKey) {
    setRenderedDocKey(docKey);
    ssrSlugRef.current = null;
    setTitle(null);
    setContent('');
    setMeta(null);
    setError(null);
    setLoading(Boolean(slug));
  }

  // Synchronously compute headings from content
  const headings = useMemo(() => {
    return extractHeadings(content);
  }, [content]);

  const loadContent = useCallback(
    async (resetCache = false, silent = false) => {
      if (!slug) {
        setLoading(false);
        return;
      }
      // Abort previous in-flight request
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const currentRequestId = ++requestIdRef.current;
      activeSlugRef.current = slug;

      ssrSlugRef.current = null;
      if (!silent) {
        setLoading(true);
        setError(null);
        setMeta(null);
      }

      try {
        let target = slug;
        if (slug === 'index' || !slug) {
          if (!folder || folder === 'docs') {
            target = 'getting-started';
          } else {
            const list = await fetchDocsList(resetCache, folder, controller.signal);
            if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;

            const preferred =
              list.find((d) => docSlug(d.name) === 'index') ??
              list.find((d) => docSlug(d.name) === 'getting-started') ??
              list[0];
            if (preferred) target = docSlug(preferred.name);
          }
        }

        let remote = await fetchRemoteDoc(target, resetCache, folder, controller.signal);
        if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;

        // If direct fetch didn't find the doc, consult docs list for fallback/redirects
        if (!remote && slug !== 'index') {
          const list = await fetchDocsList(resetCache, folder, controller.signal);
          if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;
          const match = list.find((d) => docSlug(d.name) === slug.toLowerCase());
          if (match && match.name !== target) {
            remote = await fetchRemoteDoc(match.name, resetCache, folder, controller.signal);
            if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;
          }
        }

        if (remote) {
          const stripped = stripInContentToc(remote.markdown);
          const { title: extractedTitle, content: bodyContent } = extractDocTitleAndBody(stripped);
          let finalMeta = remote.meta;
          const initialList = getInitialDocsList(folder);
          if ((!finalMeta?.contributors?.length || !finalMeta?.link) && initialList.length > 0) {
            const match = initialList.find(
              (d) => docSlug(d.name) === target.toLowerCase() || docSlug(d.name) === slug.toLowerCase(),
            );
            if (match && (match.contributors?.length || match.link)) {
              finalMeta = {
                ...match,
                ...finalMeta,
                contributors: finalMeta?.contributors?.length ? finalMeta.contributors : match.contributors,
                link: finalMeta?.link || match.link,
              };
            }
          }

          startTransition(() => {
            setError(null);
            setTitle(extractedTitle);
            setContent(bodyContent);
            setMeta(finalMeta);
            setLoading(false);
          });

          // Enrich contributors/link metadata asynchronously in the background if still missing
          if (!finalMeta?.contributors?.length || !finalMeta?.link) {
            fetchDocsList(false, folder, controller.signal)
              .then((list) => {
                if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;
                const match = list.find(
                  (d) => docSlug(d.name) === target.toLowerCase() || docSlug(d.name) === slug.toLowerCase(),
                );
                if (match && (match.contributors?.length || match.link)) {
                  setMeta((prev) => ({
                    ...match,
                    ...prev,
                    contributors: prev?.contributors?.length ? prev.contributors : match.contributors,
                    link: prev?.link || match.link,
                  }));
                }
              })
              .catch(() => {
                // ignore background metadata errors
              });
          }
        } else if (!silent) {
          setTitle(null);
          setContent('');
          // Known page that failed to load gets a fallback message with a GitHub link;
          // unknown pages keep the "does not exist" message.
          let knownName: string | null = null;
          try {
            const list = await fetchDocsList(false, folder, controller.signal);
            const match = list.find((d) => docSlug(d.name) === slug.toLowerCase());
            knownName = match?.name ?? null;
          } catch {
            // ignore
          }
          if (controller.signal.aborted || currentRequestId !== requestIdRef.current) return;
          setError(
            knownName
              ? `loadfailed:${knownName}`
              : typeof navigator !== 'undefined' && navigator.onLine === false
              ? `offline:${slug}`
              : `Documentation not found: ${slug}`,
          );
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || controller.signal.aborted || silent) {
          return;
        }
        setTitle(null);
        setContent('');
        setError(`Failed to load documentation: ${err?.message || slug}`);
      } finally {
        if (!controller.signal.aborted && currentRequestId === requestIdRef.current) {
          setLoading(false);
        }
      }
    },
    [slug, folder],
  );

  useEffect(() => {
    if (!slug) return;
    if (ssrSlugRef.current === slug) return;

    const cached = getCachedRemoteDoc(slug, folder);
    if (cached) {
      const stripped = stripInContentToc(cached.markdown);
      const { title: extractedTitle, content: bodyContent } = extractDocTitleAndBody(stripped);
      startTransition(() => {
        setError(null);
        setTitle(extractedTitle);
        setContent(bodyContent);
        setMeta(cached.meta);
        setLoading(false);
      });
      // If the hit came from session memory, no network round-trip is needed.
      // If it came from localStorage, revalidate silently in the background.
      if (cached.fromSessionMemory) {
        return;
      }
      loadContent(false, true);
      return () => {
        abortControllerRef.current?.abort();
      };
    }

    // Uncached doc: the loading state is already showing, so only fetch
    loadContent(false, false);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadContent, slug, folder]);

  useEffect(() => {
    if (initialContent && slug) {
      const cleanSlug = (slug || '').toLowerCase().replace(/_+/g, '-');
      const cacheKey = `${folder || 'docs'}:${cleanSlug}`;
      if (!docContentCache.has(cacheKey)) {
        docContentCache.set(cacheKey, { markdown: initialContent, meta: initialMeta });
      }
      writeStoredDocMarkdown(cacheKey, initialContent);
    }
  }, [initialContent, initialMeta, slug, folder]);

  // Algolia fallback suggestions when doc 404s
  useEffect(() => {
    if (!error) {
      setSuggestions([]);
      setSuggestLoading(false);
      return;
    }
    let cancelled = false;
    setSuggestLoading(true);
    (async () => {
      try {
        const res = await docsSearchClient.searchSingleIndex({
          indexName: 'documentation',
          searchParams: {
            query: slug.replace(/[-_]+/g, ' '),
            hitsPerPage: 8,
            attributesToRetrieve: ['title', 'filename', 'data', 'urlpath'],
          },
        });
        const seen = new Set<string>();
        const items: DocSuggestion[] = [];
        for (const raw of res.hits as unknown as DocsHit[]) {
          const rawPath = typeof raw.urlpath === 'string' ? raw.urlpath.trim() : '';
          const filename = (raw.filename || '').replace(/\.md$/i, '');
          const pathWithoutHash = rawPath.split('#')[0];
          const docSlugValue = pathWithoutHash.startsWith('/docs/')
            ? pathWithoutHash.slice('/docs/'.length).replace(/^\/+|\/+$/g, '')
            : pathWithoutHash.startsWith('/articles/')
            ? pathWithoutHash.slice('/articles/'.length).replace(/^\/+|\/+$/g, '')
            : pathWithoutHash.startsWith('/legal/')
            ? pathWithoutHash.slice('/legal/'.length).replace(/^\/+|\/+$/g, '')
            : filename.replace(/[_\s]+/g, '-').toLowerCase();
          if (!docSlugValue || seen.has(docSlugValue)) continue;
          seen.add(docSlugValue);
          const isKnownDocRoute = rawPath.startsWith('/docs/') || rawPath.startsWith('/articles/') || rawPath.startsWith('/legal/');
          items.push({
            path: isKnownDocRoute ? rawPath : rawPath.startsWith('/') ? rawPath : `/docs/${docSlugValue}`,
            label:
              raw.title?.trim() ||
              (filename || docSlugValue).replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            snippet: (raw.data || '').replace(/\s+/g, ' ').trim().slice(0, 160),
          });
          if (items.length >= 3) break;
        }
        let final = items;
        if (final.length === 0) {
          const list = await fetchDocsList(false, folder);
          const query = slug.replace(/[-_]+/g, ' ').toLowerCase();
          const scored = list
            .map((d) => {
              const label = d.name.replace(/[_-]+/g, ' ');
              const lower = label.toLowerCase();
              const score = lower.includes(query) || query.includes(lower) ? 2 : 0;
              return { d, label, score };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);
          final = scored.map(({ d, label }) => ({ path: `${basePath}/${docSlug(d.name)}`, label }));
        }
        if (!cancelled) setSuggestions(final);
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSuggestLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [error, slug, folder, basePath]);

  const handleResetCache = useCallback(async () => {
    setResetting(true);
    docContentCache.clear();
    docContentInflight.clear();
    try {
      await loadContent(true);
    } finally {
      setResetting(false);
    }
  }, [loadContent]);

  return {
    title,
    content,
    meta,
    headings,
    loading,
    resetting,
    error,
    suggestions,
    suggestLoading,
    handleResetCache,
    reload: loadContent,
  };
};

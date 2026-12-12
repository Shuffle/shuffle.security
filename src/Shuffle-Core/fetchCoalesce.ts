/**
 * Shares one network request between callers that ask for the same GET at the
 * same time. Different parts of a page (sidebar, page, drawers) each load the
 * signed-in user, workflows or the incident list on their own; without this
 * every one of them downloads the same answer again.
 *
 * Requests still in flight are shared, and a finished answer is reused for a
 * short while, which covers parts of a page that ask one after another during
 * the same load. The reuse time follows the backend: a fast answer is reused
 * for one second, a slow one for up to ten, so a backend that is behind is
 * asked less often instead of more.
 *
 * A write drops the answers it can change, so a read after a save always goes
 * to the server: saving stored data drops the reads of that category, any
 * other write drops everything.
 */

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

interface Shared {
  promise: Promise<Response>;
  controller: AbortController | null;
  startedAt: number;
  /** Callers still waiting; a caller without an abort signal never leaves. */
  waiters: number;
  cancellable: boolean;
}

/**
 * A request older than this is not joined; it may be hanging. Large lists on a
 * slow backend take half a minute, and asking again only slows them further.
 */
const MAX_JOIN_AGE_MS = 60_000;

const abortError = (signal: AbortSignal): unknown =>
  (signal as AbortSignal & { reason?: unknown }).reason ??
  new DOMException('The operation was aborted.', 'AbortError');

/** A finished answer is handed to identical requests for at least this long. */
const MIN_REUSE_MS = 1_000;
/** ...and never longer than this, however slow the backend is. */
const MAX_REUSE_MS = 10_000;

/** Twice the time the answer took, within the limits above. */
export const reuseWindowMs = (tookMs: number): number =>
  Math.min(MAX_REUSE_MS, Math.max(MIN_REUSE_MS, Math.round(tookMs * 2)));

// A POST that only looks things up. It is not shared (its answer depends on
// data other requests change), and it does not drop any stored answers either.
const LOOKUP_POST = /\/api\/v2\/correlations(?:\?|$)/;

// Saves to stored data. The body names the category that changed.
const DATASTORE_WRITE = /\/(?:set_cache|delete_cache)(?:\?|$)|\/api\/v2\/datastore(?:[/?]|$)/;
const CATEGORY_IN_BODY = /"category"\s*:\s*"([^"\\]+)"/g;

/** Categories a stored-data save touches, or null when that cannot be told. */
const writtenCategories = (url: string, init?: RequestInit): string[] | null => {
  if (!DATASTORE_WRITE.test(url)) return null;
  const found = new Set<string>();
  const fromPath = /\/datastore\/category\/([^/?]+)/.exec(url);
  if (fromPath?.[1]) {
    try { found.add(decodeURIComponent(fromPath[1])); } catch { found.add(fromPath[1]); }
  }
  if (typeof init?.body === 'string') {
    for (const match of init.body.matchAll(CATEGORY_IN_BODY)) {
      if (match[1]) found.add(match[1]);
    }
  }
  return found.size > 0 ? Array.from(found) : null;
};

// Reads the backend takes as POST: one stored item, or a search. They change nothing.
const READ_POST = /\/(?:get_cache|search)(?:\?|$)/;

const urlOf = (input: RequestInfo | URL): string =>
  typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

const shareKey = (input: RequestInfo | URL, init?: RequestInit): string | null => {
  if (typeof input !== 'string' && !(input instanceof URL)) return null;
  const method = (init?.method || 'GET').toUpperCase();
  const url = String(input);
  let body = '';
  if (method === 'POST' && READ_POST.test(url) && typeof init?.body === 'string') {
    // get_cache reads one stored item with a POST; it changes nothing.
    body = init.body;
  } else if (method !== 'GET' || init?.body != null) {
    return null;
  }
  // The caller asked for a fresh answer explicitly.
  if (init?.cache === 'no-store' || init?.cache === 'no-cache' || init?.cache === 'reload') return null;
  try {
    // Only the headers that decide whose data comes back; callers differ in
    // harmless ones such as Content-Type on a read.
    const headers = new Headers(init?.headers);
    return [
      method,
      url,
      init?.credentials || '',
      headers.get('authorization') || '',
      headers.get('org-id') || '',
      body,
    ].join('|');
  } catch {
    return null;
  }
};

export const createCoalescedFetch = (original: FetchLike): FetchLike => {
  const inFlight = new Map<string, Shared>();
  const recent = new Map<string, { response: Response; at: number; reuseMs: number }>();

  // Forget what a write may have changed. A read still in flight is dropped
  // from the map too, so its answer reaches the callers already waiting but is
  // never kept for reuse after the write.
  const forget = (categories: string[] | null) => {
    if (!categories) {
      inFlight.clear();
      recent.clear();
      return;
    }
    const needles = categories.flatMap((c) => [c, encodeURIComponent(c)]);
    const touched = (key: string) => needles.some((n) => key.includes(n));
    for (const key of Array.from(inFlight.keys())) if (touched(key)) inFlight.delete(key);
    for (const key of Array.from(recent.keys())) if (touched(key)) recent.delete(key);
  };

  return (input, init) => {
    const key = shareKey(input, init);
    if (!key) {
      // A write may change what a read returns, so reads that start after it
      // must not join a read that began before it.
      const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
      const url = urlOf(input);
      if (method !== 'GET' && !READ_POST.test(url) && !LOOKUP_POST.test(url)) {
        forget(writtenCategories(url, init));
      }
      return original(input, init);
    }

    const signal = init?.signal ?? null;
    if (signal?.aborted) return Promise.reject(abortError(signal));

    // Parts of a page that ask one after another, moments apart, get the
    // answer that just arrived instead of downloading it again.
    const done = recent.get(key);
    if (done) {
      if (Date.now() - done.at < done.reuseMs) return Promise.resolve(done.response.clone());
      recent.delete(key);
    }

    let shared = inFlight.get(key);
    if (shared && Date.now() - shared.startedAt > MAX_JOIN_AGE_MS) shared = undefined;

    if (!shared) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const { signal: _ignored, ...rest } = init || {};
      const created: Shared = {
        controller,
        startedAt: Date.now(),
        waiters: 0,
        cancellable: true,
        promise: original(input, controller ? { ...rest, signal: controller.signal } : rest),
      };
      // False once a write dropped this request, or a newer one replaced it.
      const release = (): boolean => {
        if (inFlight.get(key) !== created) return false;
        inFlight.delete(key);
        return true;
      };
      created.promise.then((response) => {
        const current = release();
        if (response.ok && current) {
          const now = Date.now();
          recent.set(key, { response, at: now, reuseMs: reuseWindowMs(now - created.startedAt) });
          if (recent.size > 200) recent.delete(recent.keys().next().value as string);
        }
      }, release);
      inFlight.set(key, created);
      shared = created;
    }

    const entry = shared;
    entry.waiters += 1;
    if (!signal) entry.cancellable = false;

    // Every caller reads its own copy of the answer.
    const mine = entry.promise.then((response) => response.clone());
    if (!signal) return mine;

    return new Promise<Response>((resolve, reject) => {
      const onAbort = () => {
        entry.waiters -= 1;
        // Stop the download only when nobody else is waiting for it.
        if (entry.waiters <= 0 && entry.cancellable) {
          if (inFlight.get(key) === entry) inFlight.delete(key);
          entry.controller?.abort();
        }
        reject(abortError(signal));
      };
      signal.addEventListener('abort', onAbort, { once: true });
      mine.then(
        (response) => {
          signal.removeEventListener('abort', onAbort);
          resolve(response);
        },
        (error) => {
          signal.removeEventListener('abort', onAbort);
          reject(error);
        },
      );
    });
  };
};

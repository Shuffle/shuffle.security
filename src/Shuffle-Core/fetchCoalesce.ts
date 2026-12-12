/**
 * Shares one network request between callers that ask for the same GET at the
 * same time. Different parts of a page (sidebar, page, drawers) each load the
 * signed-in user, workflows or the incident list on their own; without this
 * every one of them downloads the same answer again.
 *
 * Requests still in flight are shared, and a finished answer is reused for
 * one second, which covers parts of a page that ask one after another during
 * the same load. A write (anything that is not a read) drops all of it, so a
 * read after a save always goes to the server.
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

/** A request older than this is not joined; it may be hanging. */
const MAX_JOIN_AGE_MS = 15_000;

const abortError = (signal: AbortSignal): unknown =>
  (signal as AbortSignal & { reason?: unknown }).reason ??
  new DOMException('The operation was aborted.', 'AbortError');

/** A finished answer is handed to identical requests for this long. */
const REUSE_MS = 1_000;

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
  const recent = new Map<string, { response: Response; at: number }>();
  // Bumped by every write, so an answer that was requested before a write is
  // never kept for reuse after it.
  let inFlightGeneration = 0;

  return (input, init) => {
    const key = shareKey(input, init);
    if (!key) {
      // A write may change what a read returns, so reads that start after it
      // must not join a read that began before it.
      const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
      if (method !== 'GET' && !READ_POST.test(urlOf(input))) {
        inFlight.clear();
        recent.clear();
        inFlightGeneration += 1;
      }
      return original(input, init);
    }

    const signal = init?.signal ?? null;
    if (signal?.aborted) return Promise.reject(abortError(signal));

    // Parts of a page that ask one after another, moments apart, get the
    // answer that just arrived instead of downloading it again.
    const done = recent.get(key);
    if (done) {
      if (Date.now() - done.at < REUSE_MS) return Promise.resolve(done.response.clone());
      recent.delete(key);
    }

    let shared = inFlight.get(key);
    if (shared && Date.now() - shared.startedAt > MAX_JOIN_AGE_MS) shared = undefined;

    if (!shared) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const generation = inFlightGeneration;
      const { signal: _ignored, ...rest } = init || {};
      const created: Shared = {
        controller,
        startedAt: Date.now(),
        waiters: 0,
        cancellable: true,
        promise: original(input, controller ? { ...rest, signal: controller.signal } : rest),
      };
      const release = () => {
        if (inFlight.get(key) === created) inFlight.delete(key);
      };
      created.promise.then((response) => {
        release();
        if (response.ok && inFlightGeneration === generation) {
          recent.set(key, { response, at: Date.now() });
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

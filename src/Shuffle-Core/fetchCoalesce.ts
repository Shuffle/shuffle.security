/**
 * Shares one network request between callers that ask for the same GET at the
 * same time. Different parts of a page (sidebar, page, drawers) each load the
 * signed-in user, workflows or the incident list on their own; without this
 * every one of them downloads the same answer again.
 *
 * Only requests that are still in flight are shared, so nothing is served
 * from an old answer: once a request has finished, the next caller sends a
 * new one. A write (anything that is not a GET) also stops later reads from
 * joining a read that started before it.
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

const shareKey = (input: RequestInfo | URL, init?: RequestInit): string | null => {
  if (typeof input !== 'string' && !(input instanceof URL)) return null;
  if ((init?.method || 'GET').toUpperCase() !== 'GET') return null;
  if (init?.body != null) return null;
  try {
    const headers: string[] = [];
    new Headers(init?.headers).forEach((value, name) => headers.push(`${name}:${value}`));
    headers.sort();
    return [String(input), init?.credentials || '', init?.cache || '', headers.join('\n')].join('|');
  } catch {
    return null;
  }
};

export const createCoalescedFetch = (original: FetchLike): FetchLike => {
  const inFlight = new Map<string, Shared>();

  return (input, init) => {
    const key = shareKey(input, init);
    if (!key) {
      // A write may change what a read returns, so reads that start after it
      // must not join a read that began before it.
      const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      // get_cache reads one stored item with a POST; it changes nothing.
      if (method !== 'GET' && !/\/get_cache(?:\?|$)/.test(url)) inFlight.clear();
      return original(input, init);
    }

    const signal = init?.signal ?? null;
    if (signal?.aborted) return Promise.reject(abortError(signal));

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
      const release = () => {
        if (inFlight.get(key) === created) inFlight.delete(key);
      };
      created.promise.then(release, release);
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

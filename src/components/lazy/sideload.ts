import { useEffect } from 'react';

/**
 * Background loading for things a visitor may click.
 *
 * A panel that is fetched only on its first open makes that first click wait.
 * `sideload` fetches such code after the page has finished loading and the
 * browser is idle, one piece at a time, so the page itself is never slowed
 * down and the panel is already there when it is opened. It is skipped on
 * data-saver and very slow connections, where the click fetches it instead.
 */
type Loader = () => Promise<unknown>;

const queue: Loader[] = [];
const seen = new Set<Loader>();
let draining = false;
let started = false;

const shouldSkip = (): boolean => {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!connection) return false;
  return connection.saveData === true || /(^|-)2g$/.test(connection.effectiveType ?? '');
};

const whenIdle = (run: () => void) => {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 5000 });
  else window.setTimeout(run, 1200);
};

const drain = () => {
  const next = queue.shift();
  if (!next) {
    draining = false;
    return;
  }
  draining = true;
  next()
    .catch(() => {
      // A failed background fetch is retried by the click that needs it.
      seen.delete(next);
    })
    .finally(() => whenIdle(drain));
};

const start = () => {
  started = true;
  if (!draining) whenIdle(drain);
};

/** Queue code to be fetched in the background once the page is loaded and idle. */
export const sideload = (...loaders: Loader[]) => {
  if (typeof window === 'undefined' || shouldSkip()) return;
  for (const loader of loaders) {
    if (seen.has(loader)) continue;
    seen.add(loader);
    queue.push(loader);
  }
  if (started) {
    if (!draining) whenIdle(drain);
    return;
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};

/** Sideload from a component: queued once it has mounted, while `enabled` is true. */
export const useSideload = (loader: Loader, enabled = true) => {
  useEffect(() => {
    if (enabled) sideload(loader);
  }, [loader, enabled]);
};

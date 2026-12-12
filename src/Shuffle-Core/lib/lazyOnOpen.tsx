import React from 'react';

/**
 * Wraps a drawer or dialog that takes an `open` prop so its code is not part
 * of the surface that merely contains it. Nothing renders until it is first
 * opened; from then on it stays mounted so closing still animates. The code
 * is fetched in the background once the browser is idle, so the first open
 * does not wait. Touches nothing outside the library.
 */
type Loader<P> = () => Promise<{ default: React.ComponentType<P> }>;

const warm = (loader: () => Promise<unknown>) => {
  if (typeof window === 'undefined') return;
  const run = () => {
    loader().catch(() => {
      /* the open itself retries */
    });
  };
  const start = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 6000 });
    else window.setTimeout(run, 2000);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};

export function lazyOnOpen<P extends { open?: boolean }>(loader: Loader<P>): React.ComponentType<P> {
  const Inner = React.lazy(loader) as unknown as React.ComponentType<P>;
  let warmed = false;
  const LazyOnOpen = (props: P) => {
    const opened = React.useRef(false);
    React.useEffect(() => {
      if (warmed) return;
      warmed = true;
      warm(loader);
    }, []);
    if (props.open) opened.current = true;
    if (!opened.current) return null;
    return (
      <React.Suspense fallback={null}>
        <Inner {...props} />
      </React.Suspense>
    );
  };
  LazyOnOpen.displayName = 'LazyOnOpen';
  return LazyOnOpen;
}

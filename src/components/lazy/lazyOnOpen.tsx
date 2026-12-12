import { lazy, Suspense, useRef, type ComponentType } from 'react';
import { useSideload } from './sideload';

/**
 * Wraps a drawer or dialog that takes an `open` prop so its code stays out of
 * the page's first load. Nothing renders until it is first opened; from then
 * on it stays mounted so closing still animates. Its code is fetched in the
 * background once the page is idle, so the first open does not wait.
 */
export function lazyOnOpen<P extends { open?: boolean }>(
  loader: () => Promise<{ default: ComponentType<P> }>,
): ComponentType<P> {
  const Inner = lazy(loader) as unknown as ComponentType<P>;
  const LazyOnOpen = (props: P) => {
    const opened = useRef(false);
    useSideload(loader);
    if (props.open) opened.current = true;
    if (!opened.current) return null;
    return (
      <Suspense fallback={null}>
        <Inner {...props} />
      </Suspense>
    );
  };
  LazyOnOpen.displayName = 'LazyOnOpen';
  return LazyOnOpen;
}

import { useEffect, useState } from 'react';

/**
 * Becomes true once the page has loaded and the browser is idle. Used to mount
 * heavy always-present UI (floating launchers, watchers) after the first paint
 * instead of during it. `eager` skips the wait.
 */
export function useIdleReady(eager = false): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (eager) {
      setReady(true);
      return;
    }
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const go = () => {
      if (!cancelled) setReady(true);
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(go, { timeout: 4000 });
      } else {
        timeoutId = window.setTimeout(go, 1500);
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('load', schedule);
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [eager, ready]);

  return ready;
}

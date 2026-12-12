/**
 * GlobalWorkflowRunDrawer — single app-level instance of the workflow run
 * explorer drawer. Any component (e.g. AgentUI's "View full execution"
 * button) can open it by dispatching the `workflow-run:open` window event
 * with `{ executionId }` in `detail`.
 *
 * Pages that mount their own WorkflowRunExplorerDrawer (IncidentDetailPage)
 * handle the event locally and mark it handled via `event.preventDefault()`
 * on a cancelable event; this global fallback covers every other route.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useSideload } from '@/components/lazy/sideload';

// Kept out of the first page load: fetched in the background once the page is idle, or at once on first open.
const loadDrawer = () => import('@/components/lazy/WorkflowRunExplorerDrawer');
const WorkflowRunExplorerDrawer = lazy(loadDrawer);

const GlobalWorkflowRunDrawer = () => {
  const [everOpened, setEverOpened] = useState(false);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [authorization, setAuthorization] = useState<string | undefined>(undefined);
  const { resolvedTheme } = useTheme();
  useSideload(loadDrawer);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ executionId?: string; authorization?: string }>).detail;
      if (detail?.executionId) {
        setEverOpened(true);
        setExecutionId(String(detail.executionId));
        setAuthorization(detail.authorization ? String(detail.authorization) : undefined);
      }
    };
    window.addEventListener('workflow-run:open', handler as EventListener);
    return () => window.removeEventListener('workflow-run:open', handler as EventListener);
  }, []);

  if (!everOpened) return null;

  return (
    <Suspense fallback={null}>
      <WorkflowRunExplorerDrawer
        open={!!executionId}
        executionId={executionId || ''}
        authorization={authorization}
        onClose={() => { setExecutionId(null); setAuthorization(undefined); }}
        theme={resolvedTheme}
      />
    </Suspense>
  );
};

export default GlobalWorkflowRunDrawer;

/**
 * GlobalAgentDrawer — loader for the app-level Agent drawer.
 *
 * The drawer itself (GlobalAgentDrawerImpl: Ask AI launcher, agent run UI,
 * permissions, tool pickers) is large, so it is fetched after the page is
 * idle instead of with every first page load. It is fetched immediately when
 * something asks to open it, or when it was left open last time; an open
 * request that arrives before it is ready is replayed once it has mounted.
 */

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AGENT_DRAWER_OPEN_EVENT, type AgentDrawerOpenDetail } from '@/lib/agentDrawer';
import { useIdleReady } from '@/components/lazy/useIdleReady';
import type { GlobalAgentDrawerProps } from './GlobalAgentDrawerImpl';

export type { GlobalAgentDrawerProps } from './GlobalAgentDrawerImpl';

const GlobalAgentDrawerImpl = lazy(() => import('./GlobalAgentDrawerImpl'));

const wantsDrawerNow = (): boolean => {
  try {
    if (new URLSearchParams(window.location.search).get('openPermissions') === '1') return true;
    return localStorage.getItem('shuffle_agent_drawer_open') === 'true';
  } catch {
    return false;
  }
};

const GlobalAgentDrawer = (props: GlobalAgentDrawerProps = {}) => {
  const [requested, setRequested] = useState(false);
  const pendingOpen = useRef<AgentDrawerOpenDetail | null>(null);
  const implReady = useRef(false);
  const idleReady = useIdleReady(requested);

  useEffect(() => {
    if (wantsDrawerNow()) setRequested(true);
    const onOpen = (e: Event) => {
      if (implReady.current) return;
      pendingOpen.current = (e as CustomEvent<AgentDrawerOpenDetail>).detail ?? {};
      setRequested(true);
    };
    window.addEventListener(AGENT_DRAWER_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AGENT_DRAWER_OPEN_EVENT, onOpen);
  }, []);

  if (!requested && !idleReady) return null;

  return (
    <Suspense fallback={null}>
      <GlobalAgentDrawerImpl
        {...props}
        onReady={() => {
          implReady.current = true;
          const detail = pendingOpen.current;
          pendingOpen.current = null;
          if (detail) {
            window.dispatchEvent(new CustomEvent<AgentDrawerOpenDetail>(AGENT_DRAWER_OPEN_EVENT, { detail }));
          }
        }}
      />
    </Suspense>
  );
};

export default GlobalAgentDrawer;

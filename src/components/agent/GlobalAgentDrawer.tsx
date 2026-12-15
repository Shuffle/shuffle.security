/**
 * GlobalAgentDrawer — loader for the app-level Agent drawer.
 *
 * The drawer itself (GlobalAgentDrawerImpl: Ask AI launcher, agent run UI,
 * permissions, tool pickers) is large, so it is fetched after the page is
 * idle instead of with every first page load. It is fetched immediately when
 * something asks to open it, or when it was left open last time; an open
 * request that arrives before it is ready is replayed once it has mounted.
 */

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AGENT_DRAWER_OPEN_EVENT, type AgentDrawerOpenDetail } from '@/lib/agentDrawer';
import { SEARCH_OPEN_EVENT, type SearchOpenDetail } from '@/Shuffle-Core/components/searchEvents';
import { useIdleReady } from '@/components/lazy/useIdleReady';
import { SidebarSearchDialog } from '@/components/layout/SidebarSearchDialog';
import { useAuth } from '@/context/AuthContext';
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
  const { isAuthenticated } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const openPublicSearch = useCallback((query: string) => {
    setSearchInitialQuery(query);
    setSearchOpen(true);
  }, []);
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

  // Signed-out pages have one persistent search owner. Keeping it mounted
  // after close also preserves the usecase drawer owned by the popup.
  useEffect(() => {
    if (isAuthenticated) {
      setSearchOpen(false);
      return;
    }
    const onSearchOpen = (event: Event) => {
      const detail = (event as CustomEvent<SearchOpenDetail>).detail;
      setSearchInitialQuery(typeof detail?.query === 'string' ? detail.query : '');
      setSearchOpen(true);
    };
    window.addEventListener(SEARCH_OPEN_EVENT, onSearchOpen);
    return () => window.removeEventListener(SEARCH_OPEN_EVENT, onSearchOpen);
  }, [isAuthenticated]);

  return (
    <>
      {!isAuthenticated && (
        <SidebarSearchDialog
          open={searchOpen}
          initialQuery={searchInitialQuery}
          onOpenChange={setSearchOpen}
        />
      )}
      {(requested || idleReady) && (
        <Suspense fallback={null}>
          <GlobalAgentDrawerImpl
            {...props}
            onOpenPublicSearch={openPublicSearch}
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
      )}
    </>
  );
};

export default GlobalAgentDrawer;

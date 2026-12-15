/**
 * SidebarSearchDialog — Ctrl+K powered command palette search popup.
 *
 * Uses the standardized SearchDialog from Shuffle-Core across both
 * Shuffle Security and Shuffle Automation (Shaffuru).
 *
 * The dialog is fetched once the page is idle, or at once when search is
 * opened. Until it is mounted, this wrapper answers the Ctrl+K / Cmd+K
 * shortcut and the search-open event itself, so neither is ever missed.
 */

import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { SEARCH_OPEN_EVENT } from '@/Shuffle-Core';
import { useIdleReady } from '@/components/lazy/useIdleReady';

export interface SidebarSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery?: string;
}

const SidebarSearchDialogImpl = lazy(() => import('./SidebarSearchDialogImpl'));

export const SidebarSearchDialog = ({ open, onOpenChange, initialQuery }: SidebarSearchDialogProps) => {
  const [implMounted, setImplMounted] = useState(false);
  const ready = useIdleReady(open);

  useEffect(() => {
    if (implMounted) return;
    const openSearch = () => onOpenChange(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener(SEARCH_OPEN_EVENT, openSearch);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(SEARCH_OPEN_EVENT, openSearch);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [implMounted, open, onOpenChange]);

  const handleMounted = useCallback(() => setImplMounted(true), []);

  if (!ready && !open) return null;

  return (
    <Suspense fallback={null}>
      <SidebarSearchDialogImpl open={open} onOpenChange={onOpenChange} onMounted={handleMounted} initialQuery={initialQuery} />
    </Suspense>
  );
};

export default SidebarSearchDialog;

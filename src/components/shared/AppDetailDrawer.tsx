import { lazy, Suspense, useEffect, useState } from 'react';
import { useAppDetail } from '@/Shuffle-Core/AppDetailContext';
import { useTheme } from '@/context/ThemeContext';
import { useOptionalAuth } from '@/context/AuthContext';
import { useSideload } from '@/components/lazy/sideload';

// Kept out of the first page load: fetched in the background for signed-in users once the page is idle, or at once on first open.
const loadDrawer = () => import('@/components/lazy/AppDetailDrawer');
const AppDetailDrawer = lazy(loadDrawer);

export const GlobalAppDetailDrawer = () => {
  const { currentAppName, currentAppId, focusAuthentication, isOpen, closeApp } = useAppDetail();
  const { resolvedTheme } = useTheme();
  const [everOpened, setEverOpened] = useState(false);
  const auth = useOptionalAuth();
  useSideload(loadDrawer, Boolean(auth?.isAuthenticated));

  useEffect(() => {
    if (isOpen) setEverOpened(true);
  }, [isOpen]);

  if (!everOpened && !isOpen) return null;

  return (
    <Suspense fallback={null}>
      <AppDetailDrawer
        open={isOpen}
        onClose={closeApp}
        appName={currentAppName}
        appId={currentAppId}
        focusAuthentication={focusAuthentication}
        theme={resolvedTheme}
      />
    </Suspense>
  );
};

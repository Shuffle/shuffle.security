import { lazy, Suspense, useEffect, useState } from 'react';
import { useAppDetail } from '@/Shuffle-Core/AppDetailContext';
import { useTheme } from '@/context/ThemeContext';

// Fetched the first time an app is opened, not with every page load.
const AppDetailDrawer = lazy(() => import('@/components/lazy/AppDetailDrawer'));

export const GlobalAppDetailDrawer = () => {
  const { currentAppName, focusAuthentication, isOpen, closeApp } = useAppDetail();
  const { resolvedTheme } = useTheme();
  const [everOpened, setEverOpened] = useState(false);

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
        focusAuthentication={focusAuthentication}
        theme={resolvedTheme}
      />
    </Suspense>
  );
};

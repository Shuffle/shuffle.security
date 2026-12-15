import { useCallback, useEffect, useRef, useState } from 'react';
import { SearchDialog } from '@/Shuffle-Core';
import { useLocation, useNavigate } from '@/lib/router-compat';
import { useTheme } from '@/context/ThemeContext';
import type { SidebarSearchDialogProps } from './SidebarSearchDialog';
import { docsSearchHref } from '@/lib/docsSearch';
import { isLocalSearchPath } from '@/lib/localSearchPaths';
import { UsecaseDrawer } from '@/components/lazy/drawers';
import { useAuth } from '@/context/AuthContext';
import { API_CONFIG } from '@/Shuffle-Core/api';

interface ImplProps extends SidebarSearchDialogProps {
  /** Called once the dialog (and its own shortcut listener) is mounted. */
  onMounted: () => void;
}

const SidebarSearchDialogImpl = ({ open, onOpenChange, onMounted, initialQuery }: ImplProps) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const { isAuthenticated, userInfo, isLoading } = useAuth();
  // Usecase results open in the usecase sidebar on the page the reader is already on.
  const [usecaseId, setUsecaseId] = useState<string | null>(null);
  const location = useLocation();
  const previousLocation = useRef(location.key);
  useEffect(() => {
    if (previousLocation.current !== location.key) onOpenChange(false);
    previousLocation.current = location.key;
  }, [location.key, onOpenChange]);
  const submitSearch = useCallback((query: string) => navigate(docsSearchHref(query)), [navigate]);

  useEffect(() => {
    onMounted();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
    <SearchDialog
      open={open}
      onOpenChange={onOpenChange}
      hostPlatform="security"
      onNavigate={(path: string) => navigate(path)}
      onSearchSubmit={submitSearch}
      initialQuery={initialQuery}
      isLocalPath={isLocalSearchPath}
      onOpenUsecase={setUsecaseId}
      enableCorrelations={isAuthenticated}
      isAuthenticated={isAuthenticated}
      theme={resolvedTheme}
    />
      <UsecaseDrawer
        open={usecaseId !== null}
        onClose={() => setUsecaseId(null)}
        flowId={usecaseId}
        globalUrl={API_CONFIG.baseUrl}
        userdata={userInfo}
        isLoaded={!isLoading}
        isLoggedIn={isAuthenticated}
        theme={resolvedTheme}
      />
    </>
  );
};

export default SidebarSearchDialogImpl;

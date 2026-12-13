import { useCallback, useEffect, useRef } from 'react';
import { SearchDialog } from '@/Shuffle-Core';
import { useLocation, useNavigate } from '@/lib/router-compat';
import { useTheme } from '@/context/ThemeContext';
import type { SidebarSearchDialogProps } from './SidebarSearchDialog';
import { docsSearchHref } from '@/lib/docsSearch';
import { isLocalSearchPath } from '@/lib/localSearchPaths';

interface ImplProps extends SidebarSearchDialogProps {
  /** Called once the dialog (and its own shortcut listener) is mounted. */
  onMounted: () => void;
}

const SidebarSearchDialogImpl = ({ open, onOpenChange, onMounted }: ImplProps) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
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
    <SearchDialog
      open={open}
      onOpenChange={onOpenChange}
      hostPlatform="security"
      onNavigate={(path: string) => navigate(path)}
      onSearchSubmit={submitSearch}
      isLocalPath={isLocalSearchPath}
      enableCorrelations={true}
      theme={resolvedTheme}
    />
  );
};

export default SidebarSearchDialogImpl;

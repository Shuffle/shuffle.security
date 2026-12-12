import { useEffect } from 'react';
import { SearchDialog } from '@/Shuffle-Core';
import { useNavigate } from '@/lib/router-compat';
import { useTheme } from '@/context/ThemeContext';
import type { SidebarSearchDialogProps } from './SidebarSearchDialog';

interface ImplProps extends SidebarSearchDialogProps {
  /** Called once the dialog (and its own shortcut listener) is mounted. */
  onMounted: () => void;
}

const SidebarSearchDialogImpl = ({ open, onOpenChange, onMounted }: ImplProps) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();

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
      enableCorrelations={true}
      theme={resolvedTheme}
    />
  );
};

export default SidebarSearchDialogImpl;

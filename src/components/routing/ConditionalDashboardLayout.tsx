import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { Outlet } from '@/lib/router-compat';
import { useAuth } from '@/context/AuthContext';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LandingNavbar } from '@/components/landing/LandingNavbar';

/** Layout that conditionally shows sidebar for authenticated users, navbar + content for guests */
export const ConditionalDashboardLayout = () => {
  // Render the frame from the app's own best guess right away instead of a
  // bare page while the session check runs: a cached session means the
  // sidebar, no cached session means the top bar. The check then corrects it.
  // The session cache lives in browser storage, so the server always renders
  // the signed-out frame; re-render with the cached guess right after mount.
  const { isAuthenticated } = useAuth();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (hydrated && isAuthenticated) return <DashboardLayout />;
  return (
    <>
      <LandingNavbar />
      <Box sx={{ pt: '72px', mr: { xs: 0, md: 'var(--ask-ai-panel-width, 0px)' }, transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <Outlet />
      </Box>
    </>
  );
};

/**
 * Route-level helper components ported from the Classic src/App.tsx during
 * the TanStack Start migration. Route files under src/routes/ import them
 * from here.
 *
 * Keep this file small: every route that imports it downloads everything it
 * imports. Wrappers that pull in a whole page live in their own files
 * (ConditionalDashboardLayout, AgentsRoute, UsecasesRoute).
 */
import { lazy } from 'react';
import { Navigate, useParams } from '@/lib/router-compat';
import { useAuth } from '@/context/AuthContext';

// Lazy-load the heaviest pages so route transitions render an immediate
// Suspense fallback instead of appearing to hang while the new page mounts.
export const IncidentsPage = lazy(() => import('@/pages/dashboard/IncidentsPage'));
const IncidentDetailPageImpl = lazy(() => import('@/pages/dashboard/IncidentDetailPage'));
export const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));

export const IncidentDetailPage = () => {
  const { id } = useParams<{ id?: string }>();
  // Remount on id change so all internal state/fetches reset cleanly.
  return <IncidentDetailPageImpl key={id || 'none'} />;
};

/** Guard that only allows support users; redirects others to incidents */
export const SupportOnly = ({ children }: { children: React.ReactNode }) => {
  const { userInfo } = useAuth();
  if (userInfo?.support !== true) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

/** Legacy /incidents-simple/:id → /incidents/:id redirect (preserves the id and query string).
    The route file redirects on the server via beforeLoad; this component only
    runs on the client, so guard against SSR where window is undefined. */
export const RedirectIncidentsSimple = () => {
  if (typeof window === 'undefined') return null;
  const { pathname, search } = window.location;
  const id = pathname.split('/').filter(Boolean)[1] || '';
  return <Navigate to={`/incidents/${id}${search}`} replace />;
};

/** Redirect /articles, /blog (and their /:name children) to shuffler.io with the same path. */
export const ShufflerExternalRedirect = () => {
  if (typeof window !== 'undefined') {
    const { pathname, search, hash } = window.location;
    window.location.replace(`https://shuffler.io${pathname}${search}${hash}`);
  }
  return null;
};

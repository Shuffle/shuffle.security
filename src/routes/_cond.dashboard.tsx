import { createFileRoute } from "@tanstack/react-router";
import { lazy } from 'react';
import { productPageMeta } from '@/lib/productPageSeo';
import { DashboardPage } from '@/components/routing/routeShims';
import { useAuth } from '@/context/AuthContext';

const GuestDashboardPage = lazy(() => import('@/pages/dashboard/GuestDashboardPage'));

/** Signed in: real dashboard. Signed out: same charts filled with sample data. */
const DashboardRoute = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  return isAuthenticated ? <DashboardPage /> : <GuestDashboardPage />;
};

export const Route = createFileRoute("/_cond/dashboard")({
  head: () =>
    productPageMeta("/dashboard"),
  component: DashboardRoute,
});

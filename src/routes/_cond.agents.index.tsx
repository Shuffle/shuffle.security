import { createFileRoute } from "@tanstack/react-router";
import { lazy } from 'react';
import { productPageMeta } from '@/lib/productPageSeo';
import { AgentsRoute } from '@/components/routing/AgentsRoute';
import { useAuth } from '@/context/AuthContext';

const GuestSampleView = lazy(() => import('@/pages/dashboard/GuestSampleView'));

/** Signed in: real agent page. Signed out: same page filled with sample data. */
const AgentsPage = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) return <AgentsRoute />;
  return (
    <GuestSampleView returnPath="/agents" pageName="agent activity for your own tenant">
      <AgentsRoute />
    </GuestSampleView>
  );
};

export const Route = createFileRoute("/_cond/agents/")({
  head: () =>
    productPageMeta("/agents"),
  component: AgentsPage,
});

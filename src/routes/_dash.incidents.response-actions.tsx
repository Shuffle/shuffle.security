import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import { Navigate } from '@/lib/router-compat';

export const Route = createFileRoute("/_dash/incidents/response-actions")({
  head: () =>
    productPageMeta("/incidents/response-actions"),
  component: () => <Navigate to="/monitors/response" replace />,
});

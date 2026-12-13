import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import IOCTypesPage from '@/pages/dashboard/IOCTypesPage';

export const Route = createFileRoute("/_dash/incidents/observables")({
  head: () =>
    productPageMeta("/incidents/observables"),
  component: IOCTypesPage,
});

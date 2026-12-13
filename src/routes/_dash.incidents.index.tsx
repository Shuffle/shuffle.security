import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import { IncidentsPage } from '@/components/routing/routeShims';

export const Route = createFileRoute("/_dash/incidents/")({
  head: () =>
    productPageMeta("/incidents"),
  component: IncidentsPage,
});

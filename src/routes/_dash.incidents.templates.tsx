import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import TemplatesPage from '@/pages/dashboard/TemplatesPage';

export const Route = createFileRoute("/_dash/incidents/templates")({
  head: () =>
    productPageMeta("/incidents/templates"),
  component: TemplatesPage,
});

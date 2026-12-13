import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import CustomFieldsPage from '@/pages/dashboard/CustomFieldsPage';

export const Route = createFileRoute("/_dash/incidents/custom-fields")({
  head: () =>
    productPageMeta("/incidents/custom-fields"),
  component: CustomFieldsPage,
});

import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import RulesPage from '@/pages/dashboard/RulesPage';

export const Route = createFileRoute("/_dash/detection/sigma")({
  head: () =>
    productPageMeta("/detection/sigma"),
  component: RulesPage,
});

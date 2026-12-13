import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import VulnerabilitiesPage from '@/pages/dashboard/VulnerabilitiesPage';

export const Route = createFileRoute("/_cond/vulnerabilities/")({
  head: () =>
    productPageMeta("/vulnerabilities"),
  component: VulnerabilitiesPage,
});

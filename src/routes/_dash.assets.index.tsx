import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import AssetsPage from '@/pages/dashboard/AssetsPage';

export const Route = createFileRoute("/_dash/assets/")({
  head: () =>
    productPageMeta("/assets"),
  component: () => <AssetsPage />,
});

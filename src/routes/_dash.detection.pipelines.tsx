import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import PipelinesPage from '@/pages/dashboard/PipelinesPage';

export const Route = createFileRoute("/_dash/detection/pipelines")({
  head: () =>
    productPageMeta("/detection/pipelines"),
  component: PipelinesPage,
});

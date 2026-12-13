import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import FormsPage from '@/pages/dashboard/FormsPage';

export const Route = createFileRoute("/_cond/forms/")({
  head: () =>
    productPageMeta("/forms"),
  component: FormsPage,
});

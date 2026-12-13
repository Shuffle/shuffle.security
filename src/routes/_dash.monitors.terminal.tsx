import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import HostTerminalPage from '@/pages/dashboard/HostTerminalPage';

export const Route = createFileRoute("/_dash/monitors/terminal")({
  head: () =>
    productPageMeta("/monitors/terminal"),
  component: HostTerminalPage,
});

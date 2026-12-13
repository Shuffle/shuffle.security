import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import UsersPage from '@/pages/dashboard/UsersPage';

export const Route = createFileRoute("/_dash/users")({
  head: () =>
    productPageMeta("/users"),
  component: UsersPage,
});

import { createFileRoute } from "@tanstack/react-router";
import { productPageMeta } from '@/lib/productPageSeo';
import DetectionOnboardingPage from '@/pages/dashboard/DetectionOnboardingPage';

export const Route = createFileRoute("/_dash/detection/")({
  head: () =>
    productPageMeta("/detection"),
  component: DetectionOnboardingPage,
});

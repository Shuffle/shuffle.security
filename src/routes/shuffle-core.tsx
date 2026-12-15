import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import ShuffleCoreTestPage from '@/pages/ShuffleCoreTestPage';

export const Route = createFileRoute("/shuffle-core")({
  // The billing demo on this page is the only place that uses Stripe, so the
  // Stripe script loads here instead of on every page.
  head: () => ({
    ...routeMeta({
      title: "Shuffle Core components",
      description: "Preview the Shuffle Core component library used across the platform.",
      url: "/shuffle-core",
      noindex: true,
    }),
    scripts: [{ src: "https://js.stripe.com/v3" }],
  }),
  component: ShuffleCoreTestPage,
});

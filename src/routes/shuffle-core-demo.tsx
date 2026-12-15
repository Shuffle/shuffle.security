import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import ShuffleCoreTestPage from '@/pages/ShuffleCoreTestPage';

export const Route = createFileRoute("/shuffle-core-demo")({
  // The billing demo on this page is the only place that uses Stripe, so the
  // Stripe script loads here instead of on every page.
  head: () => ({
    ...routeMeta({
      title: "Shuffle Core demo",
      description: "Interactive demo of the Shuffle Core component library.",
      url: "/shuffle-core-demo",
      noindex: true,
    }),
    scripts: [{ src: "https://js.stripe.com/v3" }],
  }),
  component: ShuffleCoreTestPage,
});

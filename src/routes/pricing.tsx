import { createFileRoute, redirect } from "@tanstack/react-router";

const PRICING_URL = "https://shuffler.io/pricing";

/**
 * Pricing lives on shuffler.io. This route exists only so /pricing resolves
 * and answers with a permanent (301) redirect instead of a 404.
 */
export const Route = createFileRoute("/pricing")({
  loader: () => {
    throw redirect({ href: PRICING_URL, statusCode: 301 });
  },
});

import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Pricing is withdrawn for now. Keep old links working without exposing
 * a pricing page or forwarding visitors to another site's checkout.
 */
export const Route = createFileRoute("/pricing")({
  loader: () => {
    throw redirect({ to: "/", statusCode: 302 });
  },
});

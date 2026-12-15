import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * Pricing is hosted on shuffler.io; always forward this site's pricing URL.
 */
export const Route = createFileRoute("/pricing")({
  loader: () => {
    throw redirect({ href: "https://shuffler.io/pricing", statusCode: 301 });
  },
});

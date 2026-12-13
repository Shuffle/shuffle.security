import { createFileRoute, redirect } from "@tanstack/react-router";
import { docsSearchHref } from "@/lib/docsSearch";

/**
 * Search lives on the documentation page. The older /search address stays
 * reachable and permanently points there, keeping the search term.
 */
export const Route = createFileRoute("/_cond/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  beforeLoad: ({ search }) => {
    throw redirect({ href: docsSearchHref(search.q ?? ""), statusCode: 301 });
  },
});

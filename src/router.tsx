// Must be first: installs crypto.randomUUID polyfill for insecure HTTP contexts
// and in-memory localStorage/sessionStorage shim for SSR.
import "./lib/crypto-polyfill";
import "./lib/browser-shims";
import "./lib/ssr-storage";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { prefetchEntryRoute } from "./lib/routePrefetch";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  // In the browser, request the opened page's code now rather than after
  // hydration and the sign-in check.
  if (typeof window !== "undefined") prefetchEntryRoute(window.location.pathname);

  return router;
};

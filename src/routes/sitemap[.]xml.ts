import { createFileRoute } from "@tanstack/react-router";
import { PUBLIC_USECASES, usecasePath } from '@/lib/usecaseSeo';
import { fetchAllPublicApps } from "@/lib/appCatalog.server";
import { appSlug } from "@/lib/appSlug";
import { PUBLIC_PRODUCT_PAGES } from '@/lib/productPageSeo';
import { canonicalDocSlug } from '@/lib/docsCanonical';

const BASE_URL = "https://shuffle.security";

/** Public, indexable static pages. Pages marked noindex are deliberately left out. */
const STATIC_PATHS = ["/", "/apps", "/usecases", "/mobile", "/docs", "/search", "/login", "/register"];

const HOME_PRIORITY = "1.0";
const USECASE_PRIORITY = "0.9";

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const fetchDocNames = async (): Promise<string[]> => {
  const base = (process.env["VITE_SHUFFLE_API_URL"] || "https://shuffler.io").replace(/\/+$/, "");
  const res = await fetch(`${base}/api/v1/docs`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Docs list failed [${res.status}]`);
  const data = (await res.json()) as { success?: boolean; list?: { name?: unknown }[] };
  if (!data.success || !Array.isArray(data.list)) throw new Error("Docs list returned no entries");
  return data.list.map((d) => d.name).filter((n): n is string => typeof n === "string" && n.length > 0);
};

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const [apps, docs] = await Promise.all([fetchAllPublicApps(), fetchDocNames()]);
          // Usecases are listed right after the homepage and carry the highest
          // priority below it; pages without a value use the standard 0.5.
          const paths = new Map<string, string | undefined>();
          const add = (path: string, priority?: string) => {
            if (!paths.has(path)) paths.set(path, priority);
          };
          add("/", HOME_PRIORITY);
          add("/usecases", USECASE_PRIORITY);
          for (const usecase of PUBLIC_USECASES) add(usecasePath(usecase), USECASE_PRIORITY);
          for (const path of STATIC_PATHS) add(path);
          for (const page of PUBLIC_PRODUCT_PAGES) add(page.path);
          for (const name of docs) add(`/docs/${encodeURIComponent(canonicalDocSlug(name))}`);
          for (const app of apps) {
            if (typeof app.name === "string" && app.name.trim()) {
              add(`/apps/${encodeURIComponent(appSlug(app.name))}`);
            }
          }
          const urls = [...paths]
            .map(
              ([p, priority]) =>
                `<url><loc>${escapeXml(BASE_URL + p)}</loc>${priority ? `<priority>${priority}</priority>` : ""}</url>`,
            )
            .join("");
          return new Response(
            `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
            { headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" } },
          );
        } catch (error) {
          // Never serve a partial sitemap; Google retries later.
          console.error("Sitemap generation failed", error);
          return new Response("Sitemap temporarily unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store", "Retry-After": "600" },
          });
        }
      },
    },
  },
});

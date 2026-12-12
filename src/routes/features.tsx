import { createFileRoute } from "@tanstack/react-router";
import Features from "@/pages/Features";

const title = "Shuffle Security Features — Incident Response & Automation";
const description =
  "Explore Shuffle Security incident management, AI agents, detection, automation, and security operations dashboards.";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://shuffle.security/features" }],
  }),
  component: Features,
});

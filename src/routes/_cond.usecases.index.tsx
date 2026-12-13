import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import { UsecasesPage } from '@/components/routing/UsecasesRoute';

const TITLE = "One-Click Security Automation Usecases";
const DESCRIPTION = "Ready-made detection, response and enrichment usecases you enable with one click, backed by a human support team.";

const UsecasesIndexPage = () => <UsecasesPage pageMeta={{ title: TITLE, description: DESCRIPTION }} />;

export const Route = createFileRoute("/_cond/usecases/")({
  head: () =>
    routeMeta({
      title: TITLE,
      description: DESCRIPTION,
      url: "/usecases",
      breadcrumbs: [{ name: 'Home', path: '/' }],
    }),
  component: UsecasesIndexPage,
});

import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import { UsecasesPage } from '@/components/routing/UsecasesRoute';

const TITLE = "Security Automation Usecases";
const DESCRIPTION = "Browse ready-made detection, response and enrichment usecases for your security stack.";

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

import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import { UsecasesPage } from '@/components/routing/UsecasesRoute';
import { UsecaseSeoSummary } from '@/components/usecases/UsecaseSeoSummary';
import {
  findPublicUsecase,
  usecasePath,
  usecaseSeoDescription,
  usecaseSeoTitle,
  usecaseStructuredData,
} from '@/lib/usecaseSeo';

const UsecaseRoutePage = () => {
  const { flowId } = Route.useParams();
  const usecase = findPublicUsecase(flowId);
  return (
    <>
      {usecase && <UsecaseSeoSummary usecase={usecase} />}
      <UsecasesPage
        pageMeta={
          usecase
            ? {
                title: usecaseSeoTitle(usecase),
                description: usecaseSeoDescription(usecase),
                url: usecasePath(usecase),
                type: 'article',
                ...(usecase.image ? { image: usecase.image } : {}),
              }
            : undefined
        }
      />
    </>
  );
};

export const Route = createFileRoute("/_cond/usecases/$flowId/")({
  head: ({ params }) => {
    const usecase = findPublicUsecase(params.flowId);
    if (!usecase) {
      // Not in the public catalog: keep it out of search results.
      return routeMeta({
        title: "Usecase",
        description: "Review and enable an automated security usecase across your connected tools.",
        url: `/usecases/${params.flowId}`,
        noindex: true,
      });
    }
    const url = usecasePath(usecase);
    const description = usecaseSeoDescription(usecase);
    const base = routeMeta({
      title: usecaseSeoTitle(usecase),
      description,
      url,
      type: 'article',
      ...(usecase.image ? { image: usecase.image } : {}),
      breadcrumbs: [
        { name: 'Home', path: '/' },
        { name: 'Usecases', path: '/usecases' },
      ],
    });
    return {
      ...base,
      meta: [
        ...base.meta,
        ...(usecase.image
          ? [
              { property: 'og:image:width', content: '1200' },
              { property: 'og:image:height', content: '630' },
            ]
          : []),
      ],
      scripts: [
        ...(base.scripts ?? []),
        {
          type: 'application/ld+json',
          children: JSON.stringify(usecaseStructuredData(usecase)),
        },
      ],
    };
  },
  component: UsecaseRoutePage,
});

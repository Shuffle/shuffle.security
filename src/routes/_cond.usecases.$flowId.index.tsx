import { createFileRoute } from "@tanstack/react-router";
import { routeMeta } from '@/lib/routeMeta';
import { UsecasesPage } from '@/components/routing/UsecasesRoute';
import { UsecaseSeoSummary } from '@/components/usecases/UsecaseSeoSummary';
import {
  findPublicUsecase,
  usecaseFlowText,
  usecasePath,
  usecaseSeoDescription,
  usecaseSeoTitle,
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
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'TechArticle',
            headline: usecaseSeoTitle(usecase),
            name: usecase.label,
            description: usecase.description,
            url: `https://shuffle.security${url}`,
            about: usecaseFlowText(usecase),
            keywords: usecase.tags.join(', '),
            ...(usecase.image ? { image: usecase.image } : {}),
            publisher: { '@type': 'Organization', name: 'Shuffle Security', url: 'https://shuffle.security' },
          }),
        },
      ],
    };
  },
  component: UsecaseRoutePage,
});

import { describe, expect, it, vi } from 'vitest';
import { canonicalDocSlug, gettingStartedRedirect } from './docsCanonical';
import { Route as UsecasesRoute } from '@/routes/_cond.usecases.index';

vi.mock('@/components/routing/UsecasesRoute', () => ({ UsecasesPage: () => null }));

describe('Documentation canonical URLs', () => {
  it('redirects the old getting-started URL while preserving query parameters and section links', () => {
    expect(gettingStartedRedirect({ pathname: '/docs/getting_started', searchStr: '?utm_source=google&view=setup', hash: 'workflow-development' }))
      .toBe('/docs/getting-started?utm_source=google&view=setup#workflow-development');
  });

  it('redirects an old link with a trailing slash', () => {
    expect(gettingStartedRedirect({ pathname: '/docs/getting_started/', searchStr: '', hash: '' }))
      .toBe('/docs/getting-started');
  });

  it('does not redirect the canonical URL or other documentation', () => {
    for (const pathname of ['/docs/getting-started', '/docs/architecture', '/docs/getting_started_other']) {
      expect(gettingStartedRedirect({ pathname, searchStr: '', hash: '' })).toBeNull();
    }
  });

  it('lists only the canonical getting-started URL in the sitemap without renaming other docs', () => {
    expect(canonicalDocSlug('getting_started')).toBe('getting-started');
    expect(canonicalDocSlug('API')).toBe('API');
  });
});

describe('Canonical metadata', () => {
  it('can declare a usecases canonical while preserving the existing indexing policy', async () => {
    const head = UsecasesRoute.options.head;
    if (!head) throw new Error('Usecases metadata is missing');
    const metadata = await head({} as Parameters<typeof head>[0]);
    expect(metadata?.links).toEqual([{ rel: 'canonical', href: 'https://shuffle.security/usecases' }]);
    expect(metadata?.meta).toContainEqual({ name: 'robots', content: 'noindex, nofollow' });
  });
});
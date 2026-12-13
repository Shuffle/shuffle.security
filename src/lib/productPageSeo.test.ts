import { describe, expect, it } from 'vitest';
import { PUBLIC_PRODUCT_PAGES, findProductPage, productPageMeta } from './productPageSeo';

const robots = (head: ReturnType<typeof productPageMeta>) =>
  head.meta.find((m) => 'name' in m && m.name === 'robots');

describe('public product page descriptions', () => {
  it('opens feature pages to search with their own address', () => {
    const head = productPageMeta('/incidents');
    expect(robots(head)).toBeUndefined();
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://shuffle.security/incidents' }]);
  });

  it('keeps single records and account pages out of search', () => {
    for (const path of ['/incidents/abc123', '/monitors/host-1', '/agents/run-1', '/admin', '/settings', '/onboarding', '/monitors/response']) {
      expect(findProductPage(path)).toBeNull();
      expect(robots(productPageMeta(path))).toBeDefined();
    }
  });

  it('matches an address with a trailing slash', () => {
    expect(findProductPage('/incidents/')?.path).toBe('/incidents');
  });

  it('gives every page unique, complete details without contractions', () => {
    const paths = PUBLIC_PRODUCT_PAGES.map((p) => p.path);
    const titles = PUBLIC_PRODUCT_PAGES.map((p) => p.title);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(titles).size).toBe(titles.length);
    for (const page of PUBLIC_PRODUCT_PAGES) {
      expect(page.description.length).toBeGreaterThanOrEqual(70);
      expect(page.description.length).toBeLessThanOrEqual(160);
      expect(page.points.length).toBeGreaterThanOrEqual(3);
      expect([page.description, page.summary, ...page.points].join(' ')).not.toMatch(/['\u2019]/);
    }
  });
});

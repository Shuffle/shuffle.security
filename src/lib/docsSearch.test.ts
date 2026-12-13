import { describe, expect, it } from 'vitest';
import { docsSearchHref, docsSearchSchema } from './docsSearch';

describe('Documentation discovery search', () => {
  it('opens documentation discovery with the submitted query', () => {
    expect(docsSearchHref('phishing')).toBe('/docs?q=phishing');
    expect(docsSearchHref(' email & incidents ')).toBe('/docs?q=email%20%26%20incidents');
  });

  it('reads a shared query and defaults missing or invalid queries to empty', () => {
    expect(docsSearchSchema.parse({ q: 'phishing' })).toEqual({ q: 'phishing' });
    expect(docsSearchSchema.parse({})).toEqual({ q: '' });
    expect(docsSearchSchema.parse({ q: 12 })).toEqual({ q: '' });
  });

  it('returns to documentation discovery when search is cleared', () => {
    expect(docsSearchHref('  ')).toBe('/docs');
  });
});
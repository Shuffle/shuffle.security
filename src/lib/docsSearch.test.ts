import { describe, expect, it } from 'vitest';
import { docsSearchHref, docsSearchSchema } from './docsSearch';
import { composeDocPromptInput, extractCleanDisplayPrompt } from './docsPromptContext';

describe('Documentation discovery search', () => {
  it('opens documentation discovery with the submitted query', () => {
    expect(docsSearchHref('phishing')).toBe('/docs?q=phishing');
    expect(docsSearchHref(' email & incidents ')).toBe('/docs?q=email%20%26%20incidents');
  });

  it('reads a shared query and defaults missing or invalid queries to empty', () => {
    expect(docsSearchSchema.parse({ q: 'phishing' })).toEqual({ q: 'phishing' });
    expect(docsSearchSchema.parse({})).toEqual({});
    expect(docsSearchSchema.parse({ q: 12 })).toEqual({});
  });

  it('uses only the visitor question when a signed-out agent prompt becomes a search', () => {
    const composed = composeDocPromptInput('How do I ingest email?', '/docs', 'Docs', null);
    expect(docsSearchHref(extractCleanDisplayPrompt(composed))).toBe('/docs?q=How%20do%20I%20ingest%20email%3F');
  });

  it('returns to documentation discovery when search is cleared', () => {
    expect(docsSearchHref('  ')).toBe('/docs');
  });
});
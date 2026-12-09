// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getUsecaseHref, navigateUsecaseLink } from './usecaseLinks';

function host(url: string) {
  Object.defineProperty(window, 'location', { value: new URL(url), configurable: true, writable: true });
  localStorage.clear();
}

afterEach(() => {
  Reflect.deleteProperty(window, '__SHUFFLE_CONFIG__');
  Reflect.deleteProperty(window, '__SHUFFLE_PRODUCT__');
  vi.unstubAllGlobals();
});

describe('embedded Usecases destinations', () => {
  it.each(['/incidents', '/vulnerabilities', '/assets', '/monitors?add_host=true', '/incidents/threat-feeds'])('opens %s in Security from shuffler.io', (path) => {
    host('https://shuffler.io/usecases');
    expect(getUsecaseHref(path)).toBe(`https://shuffle.security${path}`);
  });

  it('corrects the broken singular incident link and preserves the query and fragment', () => {
    host('https://shuffler.io/usecases');
    expect(getUsecaseHref('https://shuffler.io/incident/123?tab=timeline#comment')).toBe('https://shuffle.security/incidents/123?tab=timeline#comment');
  });

  it('keeps Security links on the current Security tenant', () => {
    host('https://uk.shuffle.security/usecases');
    expect(getUsecaseHref('/incidents')).toBe('https://uk.shuffle.security/incidents');
  });

  it('supports self-hosted Automation and Security ports', () => {
    host('http://localhost:3001/usecases');
    expect(getUsecaseHref('/assets')).toBe('http://localhost:3002/assets');
  });

  it('honors an explicitly configured Security address on another platform', () => {
    host('https://soar.example.com/usecases');
    Object.assign(window, { __SHUFFLE_CONFIG__: { SHUFFLE_SECURITY_URL: 'https://security.example.com/' } });
    expect(getUsecaseHref('/incidents')).toBe('https://security.example.com/incidents');
    Reflect.deleteProperty(window, '__SHUFFLE_CONFIG__');
  });

  it('uses Security from a Core host on a custom domain', () => {
    host('https://soar.example.com/usecases');
    Object.assign(window, { __SHUFFLE_PRODUCT__: 'core' });
    expect(getUsecaseHref('/incidents')).toBe('https://shuffle.security/incidents');
  });

  it('keeps Automation workflow links in Automation', () => {
    host('https://shuffle.security/usecases');
    expect(getUsecaseHref('/workflows/123?execution_id=456')).toBe('https://shuffler.io/workflows/123?execution_id=456');
  });

  it('does not send a Security destination through the Automation router', () => {
    host('https://shuffler.io/usecases');
    const assign = vi.fn();
    Object.defineProperty(window.location, 'assign', { value: assign });
    const navigate = vi.fn();
    navigateUsecaseLink('/monitors', navigate);
    expect(assign).toHaveBeenCalledWith('https://shuffle.security/monitors');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves host Usecases and unrelated external links alone', () => {
    host('https://shuffler.io/usecases');
    expect(getUsecaseHref('/usecases/example/details')).toBe('/usecases/example/details');
    expect(getUsecaseHref('https://example.com/incident')).toBe('https://example.com/incident');
  });
});
import { describe, expect, it } from 'vitest';
import { categoryOfReadPath, datastoreItemPath, datastoreListPath } from './datastorePaths';

describe('stored data read addresses', () => {
  it('lists a category at /api/v2/{category} with the same query', () => {
    expect(datastoreListPath('org-1', 'shuffle-security_incidents', 'top=100')).toBe('/api/v2/shuffle-security_incidents?top=100');
    expect(datastoreListPath('org-1', 'ioc_ip', 'top=1&cursor=abc')).toBe('/api/v2/ioc_ip?top=1&cursor=abc');
  });

  it('reads one item at /api/v2/{category}/{key}', () => {
    expect(datastoreItemPath('shuffle-security_configuration', 'org_settings')).toBe('/api/v2/shuffle-security_configuration/org_settings');
    expect(datastoreItemPath('ioc_url', 'url||http://a/b')).toBe('/api/v2/ioc_url/url%7C%7Chttp%3A%2F%2Fa%2Fb');
  });

  it('keeps the older address when there is no category or the name is taken', () => {
    expect(datastoreItemPath('', 'k')).toBeNull();
    expect(datastoreItemPath('workflows', 'k')).toBeNull();
    expect(datastoreListPath('org-1', '', 'top=10')).toBe('/api/v1/orgs/org-1/list_cache?top=10');
    expect(datastoreListPath('org-1', 'datastore', 'top=10')).toBe('/api/v1/orgs/org-1/list_cache?category=datastore&top=10');
  });

  it('tells which category a read address names', () => {
    expect(categoryOfReadPath('/api/v2/shuffle-security_dashboards')).toBe('shuffle-security_dashboards');
    expect(categoryOfReadPath('/api/v2/ioc_ip/1.2.3.4')).toBe('ioc_ip');
    expect(categoryOfReadPath('/api/v2/workflows/generate')).toBeNull();
  });
});

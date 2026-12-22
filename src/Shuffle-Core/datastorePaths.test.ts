import { describe, expect, it } from 'vitest';
import { categoryOfReadPath, datastoreInfoPath, datastoreItemPath, datastoreListPath, incidentsListPath, listsFromCategoryPath, isCategoryListPath, normalizeDatastoreItem, normalizeDatastoreList } from './datastorePaths';

describe('stored data read addresses', () => {
  it('lists incidents through the shared list_cache address with pagination intact', () => {
    expect(datastoreListPath('org-1', 'shuffle-security_incidents', 'top=50&cursor=abc%2Fdef')).toBe('/api/v1/orgs/org-1/list_cache?category=shuffle-security_incidents&top=50&cursor=abc%2Fdef');
    expect(incidentsListPath('org-2', 'top=1')).toBe('/api/v1/orgs/org-2/list_cache?category=shuffle-security_incidents&top=1');
    expect(listsFromCategoryPath('shuffle-security_incidents')).toBe(false);
    expect(datastoreItemPath('shuffle-security_incidents', 'incident-1')).toBe('/api/v2/shuffle-security_incidents/incident-1');
  });

  it('lists every other category at /api/v2/{category} with the same query', () => {
    expect(datastoreListPath('org-1', 'ioc_ip', 'top=100&cursor=abc')).toBe('/api/v2/ioc_ip?top=100&cursor=abc');
    expect(isCategoryListPath('https://x/api/v2/ioc_ip?top=100')).toBe(true);
    expect(isCategoryListPath('/api/v2/ioc_ip/some-key')).toBe(false);
  });

  it('keeps list_cache for the category settings and total check', () => {
    expect(datastoreInfoPath('org-1', 'ioc_ip', 'top=1')).toBe('/api/v1/orgs/org-1/list_cache?category=ioc_ip&top=1');
  });

  it('reads a /api/v2 list with its items in data and the next page in cursor', () => {
    const item = { key: 'k1', value: '{"a":1}', category: 'ioc_ip', org_id: 'org-1', created: 1 };
    const list = normalizeDatastoreList({ success: true, data: [item], cursor: 'next' }, 'ioc_ip');
    expect(list.keys).toEqual([item]);
    expect(list.cursor).toBe('next');
  });

  it('reads one item at /api/v2/{category}/{key}', () => {
    expect(datastoreItemPath('shuffle-security_configuration', 'org_settings')).toBe('/api/v2/shuffle-security_configuration/org_settings');
    expect(datastoreItemPath('ioc_url', 'url||http://a/b')).toBe('/api/v2/ioc_url/url%7C%7Chttp%3A%2F%2Fa%2Fb');
  });

  it('keeps the older address when there is no category or the name is taken', () => {
    expect(datastoreItemPath('', 'k')).toBeNull();
    expect(datastoreItemPath('workflows', 'k')).toBeNull();
    expect(datastoreListPath('org-1', '', 'top=10')).toBe('/api/v1/orgs/org-1/list_cache?top=10');
  });

  it('tells which category a read address names', () => {
    expect(categoryOfReadPath('/api/v2/shuffle-security_dashboards')).toBe('shuffle-security_dashboards');
    expect(categoryOfReadPath('/api/v2/ioc_ip/1.2.3.4')).toBe('ioc_ip');
    expect(categoryOfReadPath('/api/v2/workflows/generate')).toBeNull();
  });

  it('reads a bare list of incidents as items keyed by the incident ID', () => {
    const out = normalizeDatastoreList([{ finding_uid: 'abc', title: 'One' }, { finding_info: { uid: 'def' } }], 'shuffle-security_incidents', 'org-1');
    expect(out.keys.map((k) => k.key)).toEqual(['abc', 'def']);
    expect(JSON.parse(out.keys[0]!.value).title).toBe('One');
    expect(out.keys[0]!.org_id).toBe('org-1');
  });

  it('keeps the older list answer as it is', () => {
    const item = { key: 'abc', value: '{}', org_id: 'org-1', category: 'shuffle-security_incidents' };
    const out = normalizeDatastoreList({ keys: [item], cursor: 'next', total_amount: 7 }, 'shuffle-security_incidents');
    expect(out.keys).toEqual([item]);
    expect(out.cursor).toBe('next');
    expect(out.total_amount).toBe(7);
  });

  it('reads a bare item value, and a missing item', () => {
    const got = normalizeDatastoreItem({ sla: { high: 4 } }, 'org_settings', 'shuffle-security_configuration');
    expect(got.key).toBe('org_settings');
    expect(JSON.parse(got.value)).toEqual({ sla: { high: 4 } });
    const missing = normalizeDatastoreItem({ success: false, reason: 'No values found for this key and category' }, 'k', 'c');
    expect(missing.success).toBe(false);
    expect(missing.value).toBeUndefined();
    const legacy = { success: true, key: 'k', value: '{"a":1}' };
    expect(normalizeDatastoreItem(legacy, 'k', 'c')).toBe(legacy);
  });
});

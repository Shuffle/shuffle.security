import { describe, expect, it } from 'vitest';
import { subOrgFetchTargets } from './subOrgFetchTargets';

const orgs = [{ id: 'parent' }, { id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

describe('subOrgFetchTargets', () => {
  it('requests every sub-tenant except the current one on a full load', () => {
    expect(subOrgFetchTargets(orgs, 'parent').map(o => o.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('requests only the failed sub-tenants on retry', () => {
    expect(subOrgFetchTargets(orgs, 'parent', new Set(['b', 'd'])).map(o => o.id)).toEqual(['b', 'd']);
  });

  it('requests nothing on retry when no sub-tenant failed', () => {
    expect(subOrgFetchTargets(orgs, 'parent', new Set())).toEqual([]);
  });
});

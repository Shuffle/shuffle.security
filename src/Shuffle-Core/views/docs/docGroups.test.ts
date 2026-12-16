import { describe, expect, it } from 'vitest';
import {
  DOC_GROUPS,
  getDocDisplayLabel,
  getDocGroup,
  groupDocs,
  normalizeSlug,
} from './docGroups';
import * as hostGroups from '../../../lib/docGroups';

describe('doc groups', () => {
  it('is the same list the host app uses', () => {
    expect(hostGroups.DOC_GROUPS).toBe(DOC_GROUPS);
    expect(hostGroups.getDocGroup).toBe(getDocGroup);
    expect(hostGroups.getDocDisplayLabel).toBe(getDocDisplayLabel);
  });

  it('keeps every slug in a single group', () => {
    const slugs = DOC_GROUPS.flatMap((group) => group.slugs);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('only lists normalised slugs', () => {
    for (const group of DOC_GROUPS) {
      for (const slug of group.slugs) expect(slug).toBe(normalizeSlug(slug));
    }
  });

  it('finds a group from underscore or hyphen slugs', () => {
    expect(getDocGroup('getting_started').id).toBe('usability');
    expect(getDocGroup('getting-started').id).toBe('usability');
    expect(getDocGroup('triggers').id).toBe('automation');
    expect(getDocGroup('liquid').id).toBe('automation');
    expect(getDocGroup('index').id).toBe('usability');
    expect(getDocGroup('not-a-real-doc').id).toBe('usability');
  });

  it('labels docs with overrides and formats the rest', () => {
    expect(getDocDisplayLabel('getting_started')).toBe('Getting Started');
    expect(getDocDisplayLabel('liquid')).toBe('Liquid Templating');
    expect(getDocDisplayLabel('some_new_doc')).toBe('Some New Doc');
  });

  it('groups a doc list in group order and puts unknown docs under More', () => {
    const groups = groupDocs([{ name: 'triggers' }, { name: 'api' }, { name: 'mystery' }]);
    expect(groups.map((group) => group.id)).toEqual(['usability', 'automation', 'other']);
  });
});

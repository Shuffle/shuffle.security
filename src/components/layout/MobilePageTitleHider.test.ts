import { describe, expect, it } from 'vitest';
import { headingRepeatsTitle } from './MobilePageTitleHider';

describe('headingRepeatsTitle', () => {
  it('hides a heading with the same text as the top bar', () => {
    expect(headingRepeatsTitle('Usecases', 'Usecases', '/usecases')).toBe(true);
  });

  it('hides a shorter form of the top bar title', () => {
    expect(headingRepeatsTitle('Assets', 'Assets & Hosts', '/assets')).toBe(true);
    expect(headingRepeatsTitle('Tenants', 'Tenant Management', '/admin/tenants')).toBe(true);
  });

  it('hides known differently worded headings', () => {
    expect(headingRepeatsTitle('Tenant Admin', 'Admin Overview', '/admin')).toBe(true);
  });

  it('hides the renamed incident list heading', () => {
    expect(headingRepeatsTitle('Cases', 'Incidents', '/incidents')).toBe(true);
  });

  it('keeps an item name on a detail page', () => {
    expect(headingRepeatsTitle('OpenSSL vulnerabilities on web-01', 'Vulnerabilities', '/vulnerabilities/abc')).toBe(false);
    expect(headingRepeatsTitle('Phishing incident', 'Incident Details', '/incidents/123')).toBe(false);
  });
});

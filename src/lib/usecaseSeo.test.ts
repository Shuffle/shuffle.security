import { describe, expect, it } from 'vitest';
import { DEFAULT_USECASES, filterVisibleUsecases } from '@/Shuffle-Core/config/usecases';
import { PUBLIC_USECASES, findPublicUsecase, usecaseSeoDescription } from './usecaseSeo';

describe('usecase search engine data', () => {
  it('advertises exactly the usecases a signed-out visitor sees on /usecases', () => {
    const visible = filterVisibleUsecases(DEFAULT_USECASES, { isAuthenticated: false }).map((u) => u.id);
    expect(PUBLIC_USECASES.map((u) => u.id)).toEqual(visible);
    expect(visible.length).toBeGreaterThan(0);
  });

  it('keeps hidden and support-only usecases out of search', () => {
    expect(findPublicUsecase('asset_management_case_management_vuln_response_1')).toBeNull();
    expect(findPublicUsecase('network_siem_1')).toBeNull();
    expect(findPublicUsecase('does_not_exist')).toBeNull();
  });

  it('resolves both the name address and the id to one canonical address', () => {
    expect(findPublicUsecase('email_reports')?.slug).toBe('email_reports');
    expect(findPublicUsecase('email_case_management_1')?.slug).toBe('email_reports');
    expect(findPublicUsecase('Email%20reports')?.slug).toBe('email_reports');
  });

  it('has an absolute share image for every public usecase', () => {
    for (const usecase of PUBLIC_USECASES) {
      expect(usecase.image, usecase.id).toMatch(/^https:\/\/shuffle\.security\/.+\.png$/);
    }
  });

  it('keeps descriptions within search result length', () => {
    for (const usecase of PUBLIC_USECASES) {
      expect(usecaseSeoDescription(usecase).length).toBeLessThanOrEqual(158);
    }
  });
});

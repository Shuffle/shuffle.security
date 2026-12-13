import { describe, expect, it } from 'vitest';
import { DEFAULT_USECASES, filterVisibleUsecases } from '@/Shuffle-Core/config/usecases';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PUBLIC_USECASES,
  findPublicUsecase,
  usecaseLlmsLines,
  SUPPORT_TEXT,
  USECASE_SETUP_TEXT,
  usecaseSeoDescription,
  usecaseSeoTitle,
  usecaseStructuredData,
} from './usecaseSeo';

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

describe('usecase details for crawlers and agents', () => {
  it('names the tools each usecase connects, with examples', () => {
    for (const usecase of PUBLIC_USECASES) {
      expect(usecase.tools.length, usecase.id).toBeGreaterThan(0);
      expect(usecase.phaseSummary, usecase.id).not.toBe('');
      for (const group of usecase.tools) {
        expect(group.description, usecase.id).not.toBe('');
        expect(group.examples.length, usecase.id).toBeGreaterThan(0);
      }
    }
    const email = findPublicUsecase('email_reports');
    expect(email?.tools.map((t) => `${t.role}:${t.label}`)).toEqual(['source:Email', 'destination:Cases']);
  });

  it('describes the usecase and its example tools in structured data', () => {
    const data = usecaseStructuredData(findPublicUsecase('email_reports')!);
    expect(data.url).toBe('https://shuffle.security/usecases/email_reports');
    expect(data.abstract).toContain('agent');
    expect(data.mentions.map((m) => m.name)).toContain('Microsoft 365');
  });

  it('lists every public usecase in /llms.txt', () => {
    const llms = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    for (const line of usecaseLlmsLines()) expect(llms).toContain(line);
  });

  it('tells searchers that setup is one click and that a human team can be reached', () => {
    const usecase = findPublicUsecase('email_reports')!;
    expect(usecaseSeoTitle(usecase)).toBe('Email reports: One-Click Security Automation');
    expect(USECASE_SETUP_TEXT).toContain('one click');
    expect(SUPPORT_TEXT).toContain('human team');
    expect(usecaseStructuredData(usecase).publisher.contactPoint.email).toBe('support@shuffler.io');
  });
});

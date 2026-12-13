import { describe, expect, it } from 'vitest';
import { DEFAULT_USECASES, filterVisibleUsecases } from '@/Shuffle-Core/config/usecases';
import { extractCleanDisplayPrompt } from './docsPromptContext';
import {
  USECASE_PROMPT_START,
  composePageUsecasesPromptInput,
  composeUsecasePromptInput,
  usecasesForPage,
} from './usecasePromptContext';

const publicIds = filterVisibleUsecases(DEFAULT_USECASES, { isAuthenticated: false }).map((u) => u.id);

describe('usecase details on every page for the assistant', () => {
  it('offers exactly the usecases listed on /usecases, whatever the page', () => {
    for (const path of ['/incidents', '/vulnerabilities', '/monitors', '/detection/sigma', '/settings', '/']) {
      const { relevant, others } = usecasesForPage(path);
      expect([...relevant, ...others].map((u) => u.id).sort(), path).toEqual([...publicIds].sort());
    }
  });

  it('puts the usecases that fit the page first', () => {
    const vuln = usecasesForPage('/vulnerabilities');
    expect(vuln.relevant.map((u) => u.id)).toContain('vulnerability_ingestion_1');
    expect(vuln.relevant.map((u) => u.id)).not.toContain('email_case_management_1');
    expect(usecasesForPage('/incidents').relevant.map((u) => u.id)).toContain('email_case_management_1');
  });

  it('tells the assistant that usecases are one click to enable and hides the block from the chat', () => {
    const prompt = composePageUsecasesPromptInput('What should I set up next?', '/incidents');
    expect(prompt).toContain('one click');
    expect(prompt).toContain('/usecases/email_reports');
    expect(extractCleanDisplayPrompt(prompt)).toBe('What should I set up next?');
  });

  it('does not add a second block on the Usecases pages', () => {
    const own = composeUsecasePromptInput('How do I enable this?', 'email_reports');
    const again = composePageUsecasesPromptInput(own, '/usecases/email_reports');
    expect(again.split(USECASE_PROMPT_START).length).toBe(2);
  });
});

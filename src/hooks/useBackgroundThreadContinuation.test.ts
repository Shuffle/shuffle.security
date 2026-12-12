import { describe, expect, it } from 'vitest';
import { rememberSkippedSibling, siblingRecentlySkipped } from './useBackgroundThreadContinuation';

describe('thread merge sibling skipping', () => {
  it('does not reload a sibling found not mergeable for ten minutes', () => {
    rememberSkippedSibling('Primary-1', 'sib-1', 1_000);
    expect(siblingRecentlySkipped('primary-1', 'SIB-1', 1_000 + 9 * 60_000)).toBe(true);
    expect(siblingRecentlySkipped('primary-1', 'sib-1', 1_000 + 10 * 60_000 + 1)).toBe(false);
  });

  it('only skips for the primary it was checked against', () => {
    rememberSkippedSibling('primary-a', 'sib-2', 1_000);
    expect(siblingRecentlySkipped('primary-b', 'sib-2', 2_000)).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSystemTheme, resolveTheme } from './ThemeContext';

afterEach(() => vi.unstubAllGlobals());

describe('Website system theme', () => {
  it('uses light before browser preferences are available', () => {
    vi.stubGlobal('window', undefined);
    expect(getSystemTheme()).toBe('light');
    expect(resolveTheme('system')).toBe('light');
  });

  it.each([[false, 'light'], [true, 'dark']] as const)('follows the browser dark preference %s', (matches, expected) => {
    const matchMedia = vi.fn(() => ({ matches }));
    vi.stubGlobal('window', { matchMedia });
    expect(resolveTheme('system')).toBe(expected);
    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
  });

  it('falls back to light when browser preference detection is missing or fails', () => {
    vi.stubGlobal('window', {});
    expect(getSystemTheme()).toBe('light');
    vi.stubGlobal('window', { matchMedia: () => { throw new Error('Unavailable'); } });
    expect(getSystemTheme()).toBe('light');
  });

  it('preserves explicit light and dark choices instead of using the browser preference', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    expect(resolveTheme('light')).toBe('light');
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(resolveTheme('dark')).toBe('dark');
  });
});
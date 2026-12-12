/**
 * Theme wrapper for Shuffle-MCPs' public components.
 *
 * Each wrapped component lives in its own file under `themed/` and the
 * library entry only re-exports them. That keeps the entry free of code, so a
 * bundler can give a host just the components it imports instead of every
 * surface in the library.
 */
import '@/lib/browser-shims';
import React from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import {
  ShuffleMcpThemeProvider,
  type ShuffleMcpColorMode,
  type ShuffleMcpThemeProviderProps,
  type ShuffleTokenStyle,
  darkTokenStyle,
  lightTokenStyle,
  ensureShuffleMcpStyles,
} from '@/Shuffle-MCPs/ShuffleMcpThemeProvider';

ensureShuffleMcpStyles();
import { AuthFallbackProvider } from '@/context/AuthContext';
import { useSyncHostBaseUrl } from '@/Shuffle-Core/useSyncHostBaseUrl';

let _fallbackQueryClient: QueryClient | null = null;
function getFallbackQueryClient() {
  if (!_fallbackQueryClient) _fallbackQueryClient = new QueryClient();
  return _fallbackQueryClient;
}

const EnsureQueryClient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  let hasClient = false;
  try { useQueryClient(); hasClient = true; } catch { /* no provider above */ }
  if (hasClient) return React.createElement(React.Fragment, null, children);
  return React.createElement(QueryClientProvider, { client: getFallbackQueryClient() }, children);
};

/**
 * Every exported component accepts an optional `theme` prop:
 *   - `"light"` / `"dark"` — pin the subtree to that scheme
 *   - `"system"` — follow the host page's `.dark` class on `<html>`
 *
 * If `theme` is omitted, defaults to `"dark"` (Shuffle's primary surface).
 * Callers can always override by passing `theme="light"` or `theme="system"`.
 *
 * `colorMode` is preserved as a legacy alias (`"auto"` == `"system"`).
 */
export type ShuffleTheme = 'light' | 'dark' | 'system';
export type WithTheme<P> = P & { theme?: ShuffleTheme; colorMode?: ShuffleMcpColorMode; /** Backend base URL. On *.shuffler.io hosts it always wins; on Shuffle Cloud elsewhere only self-hosted URLs are honored. */ globalUrl?: string };

const resolveMode = (theme?: ShuffleTheme, colorMode?: ShuffleMcpColorMode): ShuffleMcpColorMode => {
  if (theme === 'light' || theme === 'dark') return theme;
  if (theme === 'system') return 'auto';
  if (colorMode) return colorMode;
  return 'auto';
};

export const withMcpTheme = <P extends object>(Inner: React.ComponentType<P>, displayName: string) => {
  const Wrapped: React.FC<WithTheme<P>> = ({ theme, colorMode, ...rest }) => {
    useSyncHostBaseUrl((rest as any).globalUrl);
    return React.createElement(
      EnsureQueryClient,
      null,
      React.createElement(
        AuthFallbackProvider,
        null,
        React.createElement(
          ShuffleMcpThemeProvider,
          { mode: resolveMode(theme, colorMode) },
          React.createElement(Inner as React.ComponentType<any>, { ...(rest as P), theme, colorMode }),
        ),
      ),
    );
  };
  Wrapped.displayName = `ShuffleMCPs(${displayName})`;
  return Wrapped as React.ComponentType<WithTheme<P>>;
};

export const withMcpThemeRef = <P extends object, R>(Inner: React.ForwardRefExoticComponent<P & React.RefAttributes<R>>, displayName: string) => {
  const Wrapped = React.forwardRef<R, WithTheme<P>>(({ theme, colorMode, ...rest }, ref) => {
    useSyncHostBaseUrl((rest as any).globalUrl);
    return React.createElement(
      EnsureQueryClient,
      null,
      React.createElement(
        AuthFallbackProvider,
        null,
        React.createElement(
          ShuffleMcpThemeProvider,
          { mode: resolveMode(theme, colorMode) },
          React.createElement(Inner as React.ComponentType<any>, { ...(rest as P), theme, colorMode, ref }),
        ),
      ),
    );
  });
  Wrapped.displayName = `ShuffleMCPs(${displayName})`;
  return Wrapped as React.ForwardRefExoticComponent<WithTheme<P> & React.RefAttributes<R>>;
};

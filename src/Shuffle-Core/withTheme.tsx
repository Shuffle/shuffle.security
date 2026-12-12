/**
 * Theme wrapper for Shuffle-Core's public components.
 *
 * Each wrapped component lives in its own file under `themed/` and the
 * library entry only re-exports them. That keeps the entry free of code, so a
 * bundler can give a host just the components it imports instead of every
 * surface in the library.
 */
import React from "react";
import {
  ShuffleCoreThemeProvider,
  type ShuffleColorMode,
  type ShuffleTokenStyle,
  darkTokenStyle,
  lightTokenStyle,
  ensureShuffleCoreStyles,
} from "./components/ShuffleCoreThemeProvider";

ensureShuffleCoreStyles();
import {
  QueryClient,
  QueryClientProvider,
  QueryClientContext,
} from "@tanstack/react-query";
import { AuthFallbackProvider } from "@/context/AuthContext";
import { useSyncHostBaseUrl } from "./useSyncHostBaseUrl";

/**
 * Wrap a Shuffle-Core surface in the theme provider. Every exported
 * component accepts an optional `theme` prop:
 *   - `"light"` / `"dark"` — pin the subtree to that scheme
 *   - `"system"` — follow the host page's `.dark` class on `<html>`
 *
 * If `theme` is omitted, defaults to `"dark"` (Shuffle's primary surface).
 * Callers can always override by passing `theme="light"` or `theme="system"`.
 *
 * `colorMode` is kept as a legacy alias (`"auto"` == `"system"`). We avoid
 * the name `mode` so we don't collide with component-specific props
 * (e.g. AutomationDashboard's `mode: 'apps' | 'workflows'`).
 */
export type ShuffleTheme = "light" | "dark" | "system";
export type WithTheme<P> = P & { theme?: ShuffleTheme; colorMode?: ShuffleColorMode; /** Backend base URL. On *.shuffler.io hosts it always wins; on Shuffle Cloud elsewhere only self-hosted URLs are honored. */ globalUrl?: string };

const resolveMode = (
  theme?: ShuffleTheme,
  colorMode?: ShuffleColorMode,
): ShuffleColorMode => {
  if (theme === "light" || theme === "dark") return theme;
  if (theme === "system") return "auto";
  if (colorMode) return colorMode;
  return "auto";
};

/**
 * Lazily-created fallback QueryClient. Shuffle-Core hooks use
 * @tanstack/react-query, so standalone consumers (host apps that don't ship
 * their own QueryClientProvider) need one provided by the library itself.
 * We create exactly one and reuse it across all wrapped surfaces.
 */
let fallbackQueryClient: QueryClient | null = null;
const getFallbackQueryClient = (): QueryClient => {
  if (!fallbackQueryClient) {
    fallbackQueryClient = new QueryClient({
      defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
    });
  }
  return fallbackQueryClient;
};

const EnsureQueryClient: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // If a host QueryClientProvider already exists, reuse it; otherwise install
  // our own fallback so hooks like useQuery don't blow up.
  const hostClient = React.useContext(QueryClientContext);
  if (hostClient) return <>{children}</>;
  return (
    <QueryClientProvider client={getFallbackQueryClient()}>
      {children}
    </QueryClientProvider>
  );
};

export const withTheme = <P extends object>(
  Inner: React.ComponentType<P>,
  displayName: string,
) => {
  const Wrapped: React.FC<WithTheme<P>> = ({ theme, colorMode, ...rest }) => {
    useSyncHostBaseUrl((rest as any).globalUrl);
    return (
    <EnsureQueryClient>
      <AuthFallbackProvider>
      <ShuffleCoreThemeProvider mode={resolveMode(theme, colorMode)}>
        {/* Forward `theme` to the inner component too — internal scoped
         *  surfaces (e.g. Usecases, UsecaseDrawer) need it for their own
         *  `.dark` / `.light` class on the scope wrapper, AND composed
         *  surfaces (CombinedDashboard → UsecaseDrawer) need to pass it
         *  through. Stripping it broke that chain. */}
        <Inner {...(rest as P)} theme={theme} colorMode={colorMode} />
      </ShuffleCoreThemeProvider>
      </AuthFallbackProvider>
    </EnsureQueryClient>
    );
  };
  Wrapped.displayName = `ShuffleCore(${displayName})`;
  return Wrapped;
};

export const withThemeRef = <P extends object, R>(
  Inner: React.ForwardRefExoticComponent<P & React.RefAttributes<R>>,
  displayName: string,
) => {
  const Wrapped = React.forwardRef<R, WithTheme<P>>(({ theme, colorMode, ...rest }, ref) => {
    useSyncHostBaseUrl((rest as any).globalUrl);
    return (
    <EnsureQueryClient>
      <AuthFallbackProvider>
        <ShuffleCoreThemeProvider mode={resolveMode(theme, colorMode)}>
          <Inner {...(rest as P)} theme={theme} colorMode={colorMode} ref={ref as any} />
        </ShuffleCoreThemeProvider>
      </AuthFallbackProvider>
    </EnsureQueryClient>
    );
  });
  Wrapped.displayName = `ShuffleCore(${displayName})`;
  return Wrapped as React.ForwardRefExoticComponent<WithTheme<P> & React.RefAttributes<R>>;
};

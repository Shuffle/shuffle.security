/**
 * AppDetailContent — Single source of truth for app details, authentication,
 * MCP testing, and action execution.
 *
 * Used by:
 * 1. AppDetailDrawer — in drawer mode (slide-out drawer with close button & incident stats).
 * 2. AppDetailPage — in page mode (full page with guest locking, quick info, and SEO reporting).
 */

import ShuffleMarkdown from '@/Shuffle-Core/components/Markdown';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { toast } from '@/Shuffle-Core/toast';
import {
  Download,
  Forward,
  X as CloseIcon,
  AlertCircle as ErrorOutlineIcon,
  Lock as LockOutlinedIcon,
  ArrowRight as ArrowForwardIcon,
} from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { getDatastoreByCategory, DATASTORE_CATEGORIES } from '@/Shuffle-Core/datastore';
import {
  Box,
  Typography,
  Chip,
  IconButton,
  Skeleton,
  Button,
  Tooltip,
  Divider,
  Alert,
  Collapse,
} from '@mui/material';
import { motion } from 'framer-motion';
import { isNoAuthRequired, type AppAuthentication } from '@/Shuffle-Core/components/AppAuthConfig';
import {
  appRequiresAuthentication,
  isNoAuthApp,
  getBuiltInAppMetadata,
  getBuiltInAppImage,
} from '@/Shuffle-Core/noAuthApps';
import { publicAppImage } from '@/Shuffle-Core/publicAppImages';
import type { AlgoliaSearchApp } from '@/Shuffle-Core/shuffle-mcp.helpers';
import { useAppAuth } from '@/Shuffle-Core/useAppAuth';
import { API_CONFIG, getApiUrl, getAuthHeader } from '@/Shuffle-Core/api';
import { fetchAppsViaApiConfig } from '@/Shuffle-Core/appsCache';
import { fetchAppConfig } from '@/Shuffle-Core/appConfigFetch';
import { fetchAppDoc, getCachedAppDoc, type AppDocResult } from '@/Shuffle-Core/appDocsFetch';
import AppTitleHeader, { AppIngestButton } from '@/Shuffle-Core/components/AppTitleHeader';
import { getShuffleCoreUrl } from '@/Shuffle-Core/lib/shuffleUrls';
import { getAppEditUrl } from '@/Shuffle-Core/appEditUrl';
import AppAuthSection from '@/Shuffle-Core/components/AppAuthSection';
import TryMcpSection from '@/Shuffle-Core/views/TryMcpSection';
import SingulActionsPreview, { getCategorySingulActions } from '@/Shuffle-Core/components/SingulActionsPreview';
import ApiCallViewer from '@/Shuffle-Core/components/ApiCallViewer';
import AppRelatedUsecasesRaw from '@/Shuffle-Core/components/AppRelatedUsecases';
import {
  clearActiveAppPromptContext,
  setActiveAppPromptContext,
  type AppActionSummary,
} from '@/lib/appPromptContext';

class UsecasesBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  override state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  override render() { return this.state.hasError ? null : this.props.children; }
}

const AppRelatedUsecases: typeof AppRelatedUsecasesRaw = (props) => (
  <UsecasesBoundary><AppRelatedUsecasesRaw {...props} /></UsecasesBoundary>
);
import { useQueryClient } from '@tanstack/react-query';
import { useWorkflows, fetchWorkflows, invalidateWorkflowsCache } from '@/Shuffle-Core/useWorkflows';
import {
  isVulnScannerApp,
  normalizeAppName,
  extractWorkflowAppNames,
  isEmailApp,
  EDR_PATTERNS,
  SIEM_PATTERNS,
  CASES_PATTERNS,
  COMMUNICATION_PATTERNS_NAMES,
} from '@/Shuffle-Core/ingestionDetection';
import type { ShuffleHostProps } from '@/Shuffle-Core/host-props';

export interface AppInfo {
  name: string;
  description: string;
  large_image?: string;
  categories?: string[];
  actions?: unknown[];
  authentication?: AppAuthentication;
  algoliaId?: string;
  generated?: boolean;
  app_version?: string;
  version?: string;
  [key: string]: unknown;
}

export interface AppDetailContentProps extends ShuffleHostProps {
  /** Display mode */
  mode?: 'drawer' | 'page';
  /** Whether the parent container is open/mounted (used in drawer mode to defer network requests) */
  open?: boolean;
  /** App name to load */
  appName: string | null;
  /** Pre-resolved Algolia objectID (optional fast path) */
  appId?: string | null;
  /** Pre-resolved app icon/image (optional fast path from chip/picker) */
  appImage?: string | null;
  /** Callback to close the view (drawer mode) */
  onClose?: () => void;
  /** Callback when data is refreshed */
  onRefresh?: () => void;
  /** Action when adding to canvas (builder mode) */
  onAddToCanvas?: (app: { name: string; icon: string; algoliaId?: string | null }) => void;
  /** Whether the user is authenticated. In page mode, false enables guest locked sections */
  isAuthenticated?: boolean;
  /** Active organization ID for multi-tenant scoping */
  activeOrgId?: string | null;
  /** Automatically fire Activate action once app is loaded */
  autoActivate?: boolean;
  /** Expand and scroll to the Authentication area once it is rendered. Set when
   *  the view is opened from an "authenticate this app" affordance. */
  focusAuthentication?: boolean;
  /** Show incident ingestion/forwarding stats */
  showIncidentStats?: boolean;
  /** Show quick info summary cards (Auth Type, Configurations, Status) */
  showQuickInfo?: boolean;
  /** Show the live MCP ApiCallViewer */
  showApiCallViewer?: boolean;
  /** When true and isAuthenticated is false, renders GuestLockedSection */
  allowGuestLocked?: boolean;
  /** Notifies parent when app info is resolved (useful for page SEO / usePageMeta) */
  onAppInfoLoaded?: (info: AppInfo | null) => void;
  /** Documentation resolved ahead of time (e.g. during server rendering) so it is present in the first HTML. */
  initialDoc?: AppDocResult | null;
}

/** Collapsible markdown description */
export const CollapsibleDescription = ({ description }: { description: string }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <Box
      onClick={() => setExpanded(prev => !prev)}
      sx={{
        cursor: 'pointer',
        position: 'relative',
        ...(!expanded && {
          maxHeight: '5em',
          overflow: 'hidden',
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 32,
            background: 'linear-gradient(transparent, hsl(var(--card)))',
            pointerEvents: 'none',
          },
        }),
        '& p': { fontSize: '0.78rem', lineHeight: 1.5, color: 'hsl(var(--muted-foreground))', m: 0, '&:not(:last-child)': { mb: 1 } },
        '& .not-prose p, & .not-prose .MuiTypography-root': { mb: 0, mt: 0, lineHeight: 1.5 },
        '& a': { color: 'hsl(var(--primary))', textDecoration: 'underline' },
        '& :not(pre) > code:not(.not-prose code)': { fontSize: '0.7rem', fontFamily: "'JetBrains Mono', monospace", bgcolor: 'hsl(var(--muted))', color: 'hsl(var(--foreground))', px: 0.5, borderRadius: 0.5 },
        '& ul, & ol': { pl: 2, fontSize: '0.78rem', color: 'hsl(var(--muted-foreground))' },
      }}
    >
      <ShuffleMarkdown>{description}</ShuffleMarkdown>
      {!expanded && (
        <Typography sx={{ fontSize: '0.68rem', color: 'hsl(var(--primary))', mt: 0.5, fontWeight: 500 }}>
          Show more…
        </Typography>
      )}
    </Box>
  );
};

/** Collapsible app documentation card loaded from /api/v1/docs/{appname} */
export const AppDocumentationSection = ({
  doc,
  defaultExpanded = false,
}: {
  doc: AppDocResult;
  defaultExpanded?: boolean;
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const readTime = doc.meta?.read_time;
  const sourceLink = doc.meta?.link;

  return (
    <Box
      sx={{
        mb: 4.5,
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        borderRadius: 2,
        border: '1px solid hsl(var(--border))',
        bgcolor: 'hsl(var(--card))',
        overflow: 'hidden',
      }}
    >
      <Box
        onClick={() => setExpanded(prev => !prev)}
        sx={{
          px: { xs: 2, sm: 2.5 },
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          cursor: 'pointer',
          borderBottom: expanded ? '1px solid hsl(var(--border))' : 'none',
          bgcolor: 'hsl(var(--muted) / 0.35)',
          '&:hover': { bgcolor: 'hsl(var(--muted) / 0.55)' },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, color: 'hsl(var(--foreground))' }}>
            Documentation
          </Typography>
          {typeof readTime === 'number' && readTime > 0 && (
            <Typography sx={{ fontSize: '0.72rem', color: 'hsl(var(--muted-foreground))' }}>
              {readTime} min read
            </Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
          {sourceLink && (
            <Typography
              component="a"
              href={sourceLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
              sx={{
                fontSize: '0.72rem',
                fontWeight: 500,
                color: 'hsl(var(--muted-foreground))',
                textDecoration: 'none',
                '&:hover': { color: 'hsl(var(--primary))', textDecoration: 'underline' },
              }}
            >
              Source
            </Typography>
          )}
          <Typography
            sx={{
              fontSize: '0.72rem',
              fontWeight: 600,
              color: 'hsl(var(--primary))',
              userSelect: 'none',
            }}
          >
            {expanded ? 'Hide' : 'Read docs'}
          </Typography>
        </Box>
      </Box>

      {/* Always rendered so crawlers can read it; hidden visually when collapsed. */}
      <Box
          aria-hidden={!expanded}
          sx={{
            display: expanded ? 'block' : 'none',
            p: { xs: 1.5, sm: 2 },
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            overflowX: 'hidden',
            fontSize: '0.82rem',
            lineHeight: 1.65,
            color: 'hsl(var(--foreground))',
            '& h1': { fontSize: '1.1rem', fontWeight: 700, mt: 2, mb: 1, color: 'hsl(var(--foreground))', overflowWrap: 'anywhere' },
            '& h2': { fontSize: '0.98rem', fontWeight: 600, mt: 2, mb: 0.75, color: 'hsl(var(--foreground))', overflowWrap: 'anywhere' },
            '& h3, & h4': { fontSize: '0.88rem', fontWeight: 600, mt: 1.5, mb: 0.5, color: 'hsl(var(--foreground))', overflowWrap: 'anywhere' },
            '& p': { fontSize: '0.82rem', lineHeight: 1.65, color: 'hsl(var(--foreground))', mb: 1.25, overflowWrap: 'anywhere' },
            '& .not-prose p, & .not-prose .MuiTypography-root': { mb: 0, mt: 0, lineHeight: 1.5 },
            '& ul, & ol': { pl: { xs: 2, sm: 2.5 }, mb: 1.5, color: 'hsl(var(--foreground))' },
            '& li': { mb: 0.35, overflowWrap: 'anywhere' },
            '& img': { maxWidth: '100%', height: 'auto', borderRadius: 1, my: 1 },
            '& pre': { maxWidth: '100%', overflowX: 'auto' },
            '& :not(pre) > code:not(.not-prose code)': {
              fontSize: '0.76rem',
              fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
              bgcolor: 'hsl(var(--muted))',
              color: 'hsl(var(--foreground))',
              px: 0.6,
              py: 0.15,
              borderRadius: 0.5,
              wordBreak: 'break-word',
            },
          }}
        >
          <ShuffleMarkdown disableBreaks>{doc.markdown.replace(/<!--[\s\S]*?-->/g, '')}</ShuffleMarkdown>
        </Box>
    </Box>
  );
};

/** Locked section placeholder for guests */
export const GuestLockedSection = ({ title, description, appname }: { title: string; description: string; appname: string }) => (
  <Box
    sx={{
      p: 4,
      borderRadius: 3,
      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0.01) 100%)',
      border: '1px solid hsl(var(--border))',
      textAlign: 'center',
    }}
  >
    <LockOutlinedIcon size={36} style={{ color: 'hsl(var(--muted-foreground))', marginBottom: '16px', opacity: 0.5 }} />
    <Typography variant="h6" sx={{ color: 'hsl(var(--foreground))', fontWeight: 600, mb: 1 }}>
      {title}
    </Typography>
    <Typography variant="body2" sx={{ color: 'hsl(var(--muted-foreground))', mb: 3, maxWidth: 400, mx: 'auto', lineHeight: 1.6 }}>
      {description}
    </Typography>
    <Button
      component={Link}
      to={`/register?app=${encodeURIComponent(appname)}`}
      variant="contained"
      endIcon={<ArrowForwardIcon size={16} />}
      sx={{
        px: 4,
        py: 1.25,
        borderRadius: 2,
        textTransform: 'none',
        fontWeight: 600,
        backgroundColor: '#FF6600',
        '&:hover': { backgroundColor: '#e55c00' },
      }}
    >
      Sign up to configure
    </Button>
  </Box>
);

/**
 * Compares a requested app name against a resolved app name to determine if they match,
 * close-match, or mismatch.
 */
export function checkAppNameMatch(
  requested?: string | null,
  resolved?: string | null
): {
  isMatch: boolean;
  isCloseMatch: boolean;
  mismatch: boolean;
} {
  if (!requested || !resolved) return { isMatch: true, isCloseMatch: true, mismatch: false };
  const norm = (s: string) => s.toLowerCase().trim().replace(/[\s_\-]+/g, '');
  const req = norm(requested);
  const res = norm(resolved);
  if (req === res) return { isMatch: true, isCloseMatch: true, mismatch: false };

  // Strip prefixes like "shuffle" or "shuffles"
  const stripPrefix = (s: string) => s.replace(/^shuffles?/, '');
  const reqCore = stripPrefix(req);
  const resCore = stripPrefix(res);

  if (reqCore && resCore) {
    if (reqCore === resCore) return { isMatch: true, isCloseMatch: true, mismatch: false };
    if (reqCore.includes(resCore) || resCore.includes(reqCore)) {
      return { isMatch: false, isCloseMatch: true, mismatch: false };
    }
  }

  return { isMatch: false, isCloseMatch: false, mismatch: true };
}

const APP_INFO_CACHE_TTL_MS = 5 * 60 * 1000;
const appInfoMemoryCache = new Map<string, { info: AppInfo; algoliaId: string | null; ts: number }>();

function getAppInfoCacheKey(appName?: string | null, appId?: string | null): string {
  const norm = (appName || '').toLowerCase().trim().replace(/[\s_\-]+/g, '_');
  return `${norm}::${appId || ''}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

export default function AppDetailContent({
  mode = 'drawer',
  open = true,
  appName,
  appId,
  appImage,
  onClose,
  onRefresh,
  onAddToCanvas,
  isAuthenticated = true,
  activeOrgId,
  autoActivate = false,
  focusAuthentication = false,
  showIncidentStats = mode === 'drawer',
  showQuickInfo = mode === 'page',
  showApiCallViewer = mode === 'page',
  allowGuestLocked = false,
  onAppInfoLoaded,
  initialDoc = null,
  globalUrl,
  userdata,
  isLoaded,
  isLoggedIn,
  serverside,
  theme,
  colorMode,
}: AppDetailContentProps) {
  const initialCacheHit = useMemo(() => {
    if (!appName) return null;
    const hit = appInfoMemoryCache.get(getAppInfoCacheKey(appName, appId));
    if (hit && Date.now() - hit.ts < APP_INFO_CACHE_TTL_MS) return hit;
    return null;
  }, [appName, appId]);

  const [appInfo, setAppInfo] = useState<AppInfo | null>(() => initialCacheHit?.info ?? null);
  const [appLoading, setAppLoading] = useState<boolean>(() => !initialCacheHit);
  const [isActivated, setIsActivated] = useState<boolean | null>(null);
  const [activatedAppId, setActivatedAppId] = useState<string | null>(null);
  const [activateLoading, setActivateLoading] = useState(false);
  const [resolvedAlgoliaId, setResolvedAlgoliaId] = useState<string | null>(() => initialCacheHit?.algoliaId || appId || null);
  const [authExpanded, setAuthExpanded] = useState(() => Boolean(focusAuthentication));
  const [guestAuthExpanded, setGuestAuthExpanded] = useState(() => Boolean(focusAuthentication));
  const [guestMcpExpanded, setGuestMcpExpanded] = useState(false);
  const [authSectionEl, setAuthSectionEl] = useState<HTMLElement | null>(null);

  // Contract Auth by default when switching apps unless focusAuthentication is active.
  useEffect(() => {
    setAuthExpanded(Boolean(focusAuthentication));
    setGuestAuthExpanded(Boolean(focusAuthentication));
  }, [appName, focusAuthentication]);

  // Opened from an "authenticate this app" affordance: expand the Authentication
  // area and bring it into view as soon as it exists in the drawer.
  useEffect(() => {
    if (!focusAuthentication || !open || !authSectionEl) return;
    setAuthExpanded(true);
    setGuestAuthExpanded(true);
    authSectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusAuthentication, open, authSectionEl]);
  const lastNoAuthRequiredRef = useRef<boolean | null>(null);
  const [incidentStats, setIncidentStats] = useState<{ ingested: number; forwarded: number } | null>(null);
  const [appNotFound, setAppNotFound] = useState(false);
  const [isNameMismatch, setIsNameMismatch] = useState(false);
  const [configError, setConfigError] = useState<{ status: number; message: string } | null>(null);
  const queryClient = useQueryClient();
  const { data: workflows = [], refetch: refetchWorkflows } = useWorkflows();
  const [ingestLoading, setIngestLoading] = useState(false);

  const {
    authStates,
    authenticatedApps,
    loading: appAuthLoading,
    handleAuthChange,
    handleTestConnection,
    handleSaveAuth,
    refreshAuth,
  } = useAppAuth();

  // Notify parent of loaded info
  useEffect(() => {
    onAppInfoLoaded?.(appInfo);
  }, [appInfo, onAppInfoLoaded]);

  // Fetch app info and refresh auth when opened with a new app
  useEffect(() => {
    if (!open || !appName) return;
    const cacheKey = getAppInfoCacheKey(appName, appId);
    const cachedHit = appInfoMemoryCache.get(cacheKey);
    const hasFreshCache = Boolean(cachedHit && Date.now() - cachedHit.ts < APP_INFO_CACHE_TTL_MS);

    if (hasFreshCache && cachedHit) {
      setAppInfo(cachedHit.info);
      setResolvedAlgoliaId(cachedHit.algoliaId || appId || null);
      setAppLoading(false);
    } else {
      setAppLoading(true);
      setAppInfo(null);
      setResolvedAlgoliaId(appId || null);
    }
    setIsActivated(null);
    setAppNotFound(false);
    setConfigError(null);
    if (isAuthenticated) {
      refreshAuth();
    }

    const normalizedName = appName.toLowerCase().replace(/[\s_\-]+/g, '_');
    const searchName = appName.replace(/_/g, ' ');
    const canCallBackend = isAuthenticated || Boolean(API_CONFIG.apiKey);

    let cancelled = false;

    // Fast path: pre-resolved Algolia ID
    const configPromise = (canCallBackend && appId)
      ? withTimeout(fetchAppConfig(appId), 4000, null)
      : Promise.resolve(null);

    const algoliaPromise = withTimeout((async () => {
      try {
        const { algoliasearch } = await import('algoliasearch');
        const client = algoliasearch('JNSS5CFDZZ', '33e4e3564f4f060e96e0531957bed552');
        let hits: any[] = [];
        try {
          const res = await (client as any).searchSingleIndex({
            indexName: 'appsearch',
            searchParams: { query: searchName, hitsPerPage: 10 },
          });
          hits = (res?.hits as any[]) || [];
        } catch {
          const res = await client.search({
            requests: [{ indexName: 'appsearch', query: searchName, hitsPerPage: 10 }],
          });
          hits = (res as any)?.results?.[0]?.hits || [];
        }
        // When we have an ID, the ID is the only source of truth: never let a
        // name search pick a different app.
        if (appId) {
          let byId = hits.find((h: any) => h.objectID === appId);
          if (!byId) {
            try {
              const res = await (client as any).getObject({ indexName: 'appsearch', objectID: appId });
              if (res?.objectID) byId = res;
            } catch { /* not in catalog */ }
          }
          return byId ? { hit: byId, isFallback: false } : null;
        }
        const exact =
          hits.find((h: any) =>
            h.name?.toLowerCase().replace(/[\s_\-]+/g, '_') === normalizedName
          );
        if (exact) return { hit: exact, isFallback: false };

        const close = hits.find((h: any) => checkAppNameMatch(appName, h.name).isCloseMatch);
        if (close) return { hit: close, isFallback: false };

        // Built-in apps must never be replaced by an arbitrary first hit.
        if (isNoAuthApp(appName)) return null;
        return hits.length > 0 ? { hit: hits[0], isFallback: true } : null;
      } catch {
        return null;
      }
    })(), 4000, null);

    const appsListPromise = canCallBackend
      ? withTimeout(fetchAppsViaApiConfig().catch(() => null), 4500, null)
      : Promise.resolve(null);

    (async () => {
      let algoliaId: string | null = appId || null;
      let foundMatch = false;

      const isBuiltIn = isNoAuthApp(appName);
      const builtInMeta = isBuiltIn ? getBuiltInAppMetadata(appName) : null;
      if (isBuiltIn) {
        foundMatch = true;
      }

      const configResult = await configPromise;
      if (cancelled) return;
      const configData = configResult?.ok ? configResult.data : null;
      if (configResult && !configResult.ok) {
        const status = configResult.status;
        const message =
          status === 401 ? 'You are not authorized to load this app configuration. Please sign in again.'
          : status === 403 ? 'You do not have permission to view this app configuration.'
          : status === 404 ? 'This app configuration was not found.'
          : status === 0 ? 'Could not reach the Shuffle API. Check your connection and try again.'
          : `Failed to load app configuration (HTTP ${status}).`;
        setConfigError({ status, message });
      }
      if (configData?.name) {
        foundMatch = true;
        const matchCheck = checkAppNameMatch(appName, configData.name);
        if (!isBuiltIn && matchCheck.mismatch) {
          setIsNameMismatch(true);
        }
        setAppInfo(prev => {
          const next = {
            ...(prev || {}),
            ...configData,
            large_image: configData.large_image || prev?.large_image || '',
          };
          appInfoMemoryCache.set(cacheKey, { info: next, algoliaId, ts: Date.now() });
          return next;
        });
        setAppLoading(false);
      }

      const algoliaResult = await algoliaPromise;
      if (cancelled) return;
      const match = algoliaResult?.hit || null;
      const isFallback = Boolean(algoliaResult?.isFallback);
      if (match) {
        foundMatch = true;
        if (!algoliaId) {
          algoliaId = match.objectID;
          setResolvedAlgoliaId(match.objectID);
        }
        const matchCheck = checkAppNameMatch(appName, match.name);
        if (!isBuiltIn && (isFallback || matchCheck.mismatch)) {
          setIsNameMismatch(true);
        }
        setAppInfo(prev => {
          const next: AppInfo = {
            name: prev?.name || match.name || searchName,
            description: prev?.description || match.description || '',
            large_image: prev?.large_image || match.image_url || '',
            categories: prev?.categories?.length ? prev.categories : (match.categories || []),
            actions: prev?.actions,
            authentication: prev?.authentication,
            algoliaId: algoliaId || match.objectID,
            generated: typeof prev?.generated === 'boolean' ? prev.generated : (typeof match.generated === 'boolean' ? match.generated : undefined),
            app_version: prev?.app_version || match.app_version || match.version,
          };
          appInfoMemoryCache.set(cacheKey, { info: next, algoliaId: algoliaId || match.objectID, ts: Date.now() });
          return next;
        });
        setAppLoading(false);
      }

      const appsList = await appsListPromise;
      if (cancelled) return;

      if (!algoliaId && Array.isArray(appsList)) {
        const localMatch = appsList.find((a: any) =>
          (a.name || '').toLowerCase().replace(/[\s_\-]+/g, '_') === normalizedName
        );
        if (localMatch?.id) {
          foundMatch = true;
          algoliaId = localMatch.id;
          setResolvedAlgoliaId(localMatch.id);
          setAppInfo(prev => {
            const next: AppInfo = prev ?? {
              name: localMatch.name || searchName,
              description: localMatch.description || '',
              large_image: localMatch.large_image || '',
              categories: localMatch.categories || [],
              authentication: localMatch.authentication,
              algoliaId: localMatch.id,
              generated: typeof localMatch.generated === 'boolean' ? localMatch.generated : undefined,
              app_version: localMatch.app_version || localMatch.version,
            };
            appInfoMemoryCache.set(cacheKey, { info: next, algoliaId: localMatch.id, ts: Date.now() });
            return next;
          });
          setAppLoading(false);
        }
      }

      if (canCallBackend && algoliaId && !configData) {
        const late = await withTimeout(fetchAppConfig(algoliaId), 4000, null);
        if (cancelled) return;
        if (late?.ok && late.data?.name) {
          setAppInfo(prev => {
            const next: AppInfo = {
              ...prev,
              ...late.data,
              large_image: late.data.large_image || prev?.large_image || '',
              algoliaId: algoliaId || prev?.algoliaId,
            };
            appInfoMemoryCache.set(cacheKey, { info: next, algoliaId: algoliaId || prev?.algoliaId || null, ts: Date.now() });
            return next;
          });
        } else if (late && !late.ok && !configError) {
          const status = late.status;
          const message =
            status === 401 ? 'You are not authorized to load this app configuration. Please sign in again.'
            : status === 403 ? 'You do not have permission to view this app configuration.'
            : status === 404 ? 'This app configuration was not found.'
            : status === 0 ? 'Could not reach the Shuffle API. Check your connection and try again.'
            : `Failed to load app configuration (HTTP ${status}).`;
          setConfigError({ status, message });
        }
      }

      if (cancelled) return;

      if (isBuiltIn) {
        setIsActivated(null);
        setActivatedAppId(null);
      } else if (Array.isArray(appsList)) {
        const activeMatch = appsList.find((a: any) =>
          (a.name || '').toLowerCase().replace(/[\s_\-]+/g, '_') === normalizedName && a.activated
        );
        setIsActivated(!!activeMatch);
        setActivatedAppId(activeMatch?.id || null);
      } else {
        setIsActivated(false);
      }

      setAppInfo(prev => {
        const next = prev ?? {
          name: builtInMeta?.displayName || searchName,
          description: builtInMeta?.description || '',
          large_image: builtInMeta?.image || appImage || '',
          categories: builtInMeta?.categories || ['Built-in'],
        };
        if (!isBuiltIn) {
          const finalCheck = checkAppNameMatch(appName, next.name);
          if (finalCheck.mismatch) {
            setIsNameMismatch(true);
          }
        }
        const resolvedNext: AppInfo = {
          ...next,
          name: next.name || builtInMeta?.displayName || searchName,
          description: next.description || builtInMeta?.description || '',
          large_image: next.large_image || builtInMeta?.image || appImage || '',
          categories: next.categories?.length ? next.categories : (builtInMeta?.categories || ['Built-in']),
        };
        appInfoMemoryCache.set(cacheKey, { info: resolvedNext, algoliaId, ts: Date.now() });
        return resolvedNext;
      });

      if (isBuiltIn) {
        setIsNameMismatch(false);
        setAppNotFound(false);
      } else {
        setAppNotFound(!foundMatch);
      }
      setAppLoading(false);
    })();

    return () => { cancelled = true; };
  }, [open, appName, appId, isAuthenticated]);

  // Fetch incident stats
  useEffect(() => {
    if (!open || !appName || !isAuthenticated || !showIncidentStats) {
      setIncidentStats(null);
      return;
    }

    (async () => {
      try {
        const result = await getDatastoreByCategory(DATASTORE_CATEGORIES.INCIDENTS);
        if (!result.success || !result.data) {
          setIncidentStats({ ingested: 0, forwarded: 0 });
          return;
        }

        const normalizedAppName = appName.toLowerCase().replace(/[\s_\-]+/g, '');
        let ingested = 0;
        let forwarded = 0;

        for (const item of result.data) {
          try {
            const parsed = JSON.parse(item.value);
            const productName = (parsed.metadata?.product?.name || '').toLowerCase().replace(/[\s_\-]+/g, '');
            if (productName && productName === normalizedAppName) {
              ingested++;
            }
            const forwardDest = (parsed.metadata?.product?.forward_name || parsed.forward_target || '').toLowerCase().replace(/[\s_\-]+/g, '');
            if (forwardDest && forwardDest === normalizedAppName) {
              forwarded++;
            }
          } catch {}
        }

        setIncidentStats({ ingested, forwarded });
      } catch {
        setIncidentStats({ ingested: 0, forwarded: 0 });
      }
    })();
  }, [open, appName, isAuthenticated, showIncidentStats]);

  // Matching auth entries (matches by target Algolia ID or normalized name)
  const matchingEntries = useMemo(() => {
    if (!appName && !appInfo?.name) return [];
    if (!isAuthenticated) return [];
    const norm = (s: string) => (s || '').toLowerCase().trim().replace(/[\s_\-]+/g, '_');
    const targetNormName = norm(appInfo?.name || appName || '');
    const altNormName = norm(appName || '');
    const targetId = resolvedAlgoliaId || (appInfo as any)?.id || null;

    return authenticatedApps.filter(auth => {
      const authAppName = norm(auth.app?.name || '');
      const authAppId = auth.app?.id || auth.id;
      if (targetId && authAppId === targetId) return true;
      if (targetNormName && authAppName === targetNormName) return true;
      if (altNormName && authAppName === altNormName) return true;
      return false;
    });
  }, [appName, appInfo, isAuthenticated, authenticatedApps, resolvedAlgoliaId]);

  const isBuiltIn = isNoAuthApp(appInfo?.name || appName || '');

  // App documentation (cached in localStorage across 'openapi' and 'python')
  const [appDoc, setAppDoc] = useState<AppDocResult | null>(() =>
    initialDoc ?? getCachedAppDoc(appName)
  );

  useEffect(() => {
    if (!open || !appName || isBuiltIn) {
      setAppDoc(initialDoc);
      return;
    }

    const targetDocName = appInfo?.name || appName;
    const generated = typeof appInfo?.generated === 'boolean' ? appInfo.generated : undefined;
    const version = (appInfo?.app_version || appInfo?.version || '1.0.0') as string;

    // Immediately show any localStorage hit for either the resolved app name or URL slug
    const cached =
      getCachedAppDoc(targetDocName, { generated, version }) ??
      (targetDocName !== appName ? getCachedAppDoc(appName, { generated, version }) : null);
    setAppDoc(cached ?? initialDoc);

    // Wait until app metadata has settled (or generated is explicitly known) before firing network requests
    if (appLoading && generated === undefined) return;

    let cancelled = false;
    fetchAppDoc(targetDocName, { generated, version }).then((res) => {
      if (cancelled) return;
      if (res) {
        setAppDoc(res);
      } else if (targetDocName !== appName) {
        fetchAppDoc(appName, { generated, version }).then((fallbackRes) => {
          if (!cancelled && fallbackRes) {
            setAppDoc(fallbackRes);
          }
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, appName, isBuiltIn, appLoading, appInfo?.name, appInfo?.generated, appInfo?.app_version, appInfo?.version]);

  const resolvedImage = useMemo(() => {
    if (appImage) return appImage;
    if (appInfo?.large_image) return appInfo.large_image;
    for (const entry of matchingEntries) {
      const img = (entry as any).app?.large_image || (entry as any).large_image;
      if (img) return img;
    }
    if (isBuiltIn) {
      const builtIn = getBuiltInAppImage(appInfo?.name || appName);
      if (builtIn) return builtIn;
    }
    return publicAppImage(appInfo?.name || appName || '');
  }, [appImage, appInfo, matchingEntries, isBuiltIn, appName]);

  const displayName = useMemo(() => {
    if (isBuiltIn) {
      const meta = getBuiltInAppMetadata(appInfo?.name || appName);
      if (meta?.displayName) return meta.displayName;
    }
    return (appInfo?.name || appName || '').replace(/_/g, ' ');
  }, [isBuiltIn, appInfo?.name, appName]);

  const algoliaApp: AlgoliaSearchApp | null = useMemo(() => {
    if (!appName && !appInfo?.name) return null;
    return {
      objectID: resolvedAlgoliaId || (appInfo as any)?.id || appName || '',
      name: displayName,
      image_url: resolvedImage,
      description: appInfo?.description || '',
      categories: appInfo?.categories || [],
    } as AlgoliaSearchApp;
  }, [appName, appInfo, displayName, resolvedImage, resolvedAlgoliaId]);

  const authStateKey = appInfo?.name || appName || '';
  const authState = authStates[authStateKey] || authStates[appName || ''] || {
    systemId: authStateKey,
    status: 'pending' as const,
    credentials: {},
  };

  const skipAuthentication = !appRequiresAuthentication(appInfo?.name || appName || '');
  const hasValidAuth = matchingEntries.some(e => e.validation?.valid === true);
  const hasAnyAuth = matchingEntries.length > 0 && !skipAuthentication;
  const effectiveActivated = isBuiltIn
    ? null
    : isActivated === null
      ? (hasAnyAuth ? true : null)
      : (isActivated || hasAnyAuth);
  const authCount = matchingEntries.length;

  useEffect(() => {
    if (appLoading) return;
    const noAuth = isNoAuthRequired(appInfo?.authentication);
    if (lastNoAuthRequiredRef.current === noAuth) return;
    lastNoAuthRequiredRef.current = noAuth;
    if (noAuth) setAuthExpanded(false);
  }, [appLoading, appInfo?.authentication]);

  useEffect(() => {
    lastNoAuthRequiredRef.current = null;
  }, [appName]);

  // Activate / Deactivate handler
  const handleActivateToggle = async (opts?: { silent?: boolean }) => {
    if (!appName || activateLoading) return;
    const silent = !!opts?.silent;
    const wasActivated = isActivated;
    const prevAppId = activatedAppId;
    setIsActivated(!wasActivated);
    setActivateLoading(true);
    try {
      if (wasActivated && prevAppId) {
        const res = await fetch(getApiUrl(`/api/v1/apps/${prevAppId}/deactivate`), {
          method: 'POST', credentials: 'include', headers: { ...getAuthHeader() },
        });
        if (!res.ok) throw new Error('Deactivate failed');
        setActivatedAppId(null);
        if (!silent) toast.success(`${displayName} deactivated`);
      } else {
        const appIdToActivate = resolvedAlgoliaId || (appInfo as any)?.id;
        if (!appIdToActivate) throw new Error('App ID not resolved yet');
        const activateRes = await fetch(getApiUrl(`/api/v1/apps/${appIdToActivate}/activate`), {
          method: 'GET', credentials: 'include', headers: { ...getAuthHeader() },
        });
        if (!activateRes.ok) throw new Error(`Activate failed (${activateRes.status})`);
        setActivatedAppId(appIdToActivate);
        if (!silent) toast.success(`${displayName} activated`);
      }
    } catch (err: any) {
      console.error('[Activate] Error:', err);
      if (!silent) toast.error(err?.message || 'Activation failed');
      setIsActivated(wasActivated);
      setActivatedAppId(prevAppId);
    } finally {
      setActivateLoading(false);
    }
  };

  // Auto-activate logic
  const autoActivateFiredRef = useRef<string | null>(null);
  const [autoActivatePulse, setAutoActivatePulse] = useState(false);
  useEffect(() => {
    if (!open || !autoActivate || !appName || isBuiltIn) return;
    const key = `${appName}`;
    if (autoActivateFiredRef.current === key) return;
    if (isActivated !== false) return;
    if (!resolvedAlgoliaId) return;
    if (activateLoading) return;
    autoActivateFiredRef.current = key;
    setAutoActivatePulse(true);
    handleActivateToggle({ silent: true }).finally(() => {
      setTimeout(() => setAutoActivatePulse(false), 1200);
    });
  }, [open, autoActivate, appName, isActivated, resolvedAlgoliaId, activateLoading, isBuiltIn]);

  useEffect(() => {
    if (!open) {
      autoActivateFiredRef.current = null;
      setAutoActivatePulse(false);
    }
  }, [open, appName]);

  // Ingestion workflow calculation and toggle handler
  const isVuln = useMemo(() => {
    if (!appName) return false;
    const name = appName.toLowerCase();
    const categories = (appInfo?.categories || []).map(c => c.toLowerCase());
    return isVulnScannerApp(name) || categories.includes('vulnerabilities') || categories.includes('asset_management');
  }, [appName, appInfo?.categories]);

  const isAlertSource = useMemo(() => {
    if (!appName) return false;
    const name = appName.toLowerCase();
    const categories = (appInfo?.categories || []).map(c => c.toLowerCase());
    if (COMMUNICATION_PATTERNS_NAMES.some(p => name.includes(p)) || categories.includes('communication')) return false;
    if (CASES_PATTERNS.some(p => name.includes(p)) || categories.includes('cases') || categories.includes('itsm')) return false;
    return isEmailApp(name) ||
      EDR_PATTERNS.some(p => name.includes(p)) ||
      SIEM_PATTERNS.some(p => name.includes(p)) ||
      categories.includes('siem') ||
      categories.includes('edr') ||
      categories.includes('email');
  }, [appName, appInfo?.categories]);

  const isIngestEligible = isAlertSource || isVuln;
  const targetWorkflowName = isVuln ? 'Ingest Vulnerabilities' : 'Ingest Tickets';
  const targetCategory = isVuln ? 'vulnerabilities' : 'cases';

  const ingestWorkflow = useMemo(() => {
    return workflows?.find((w: any) => (w.name || '').toLowerCase() === targetWorkflowName.toLowerCase());
  }, [workflows, targetWorkflowName]);

  const isIngestEnabled = useMemo(() => {
    if (!appName || !ingestWorkflow) return null;
    const names = extractWorkflowAppNames(ingestWorkflow);
    const inWorkflow = names.has(normalizeAppName(appName));
    if (inWorkflow) return true;
    if (!isIngestEligible) return null;
    return false;
  }, [appName, ingestWorkflow, isIngestEligible]);

  const handleToggleIngest = async () => {
    if (!appName || ingestLoading || isIngestEnabled === null) return;
    setIngestLoading(true);
    const willEnable = !isIngestEnabled;
    try {
      const canonicalName = appInfo?.name || appName;
      const normalizedTarget = normalizeAppName(canonicalName);

      const freshWfs = await fetchWorkflows(undefined, true);
      const currentIngestWf = freshWfs.find((w: any) => (w.name || '').toLowerCase() === targetWorkflowName.toLowerCase());
      const existingNames = currentIngestWf ? Array.from(extractWorkflowAppNames(currentIngestWf)) : [];

      let nextAppNames: string[];
      if (willEnable) {
        const alreadyIn = existingNames.some(n => normalizeAppName(n) === normalizedTarget);
        nextAppNames = alreadyIn ? existingNames : [...existingNames, canonicalName];
      } else {
        nextAppNames = existingNames.filter(n => normalizeAppName(n) !== normalizedTarget);
      }

      const body: Record<string, string> = {
        label: targetWorkflowName,
        category: targetCategory,
      };

      if (nextAppNames.length > 0) {
        body.app_name = nextAppNames.join(',');
      } else {
        body.action_name = 'remove';
      }

      const resp = await fetch(getApiUrl('/api/v2/workflows/generate'), {
        method: 'POST',
        credentials: 'include',
        headers: { ...getAuthHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      let payload: any = null;
      try {
        payload = await resp.json();
      } catch {
        /* empty */
      }
      if (!resp.ok || (payload && payload.success === false)) {
        const reason = payload?.reason || `Failed to update ingestion sources (${resp.status})`;
        toast.error(reason);
        return;
      }

      invalidateWorkflowsCache();
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      await refetchWorkflows();

      if (willEnable) {
        if (!hasValidAuth) {
          toast.success(`Ingest enabled for ${displayName}`, {
            description: `Please configure authentication below so alerts from ${displayName} can be ingested.`,
          });
        } else {
          toast.success(`Ingest enabled for ${displayName}`);
        }
      } else {
        toast.success(`Ingest disabled for ${displayName}`);
      }

      window.dispatchEvent(new CustomEvent('integrations-changed'));

      if (willEnable) {
        try {
          const updatedWfs = await fetchWorkflows(undefined, true);
          const updatedIngest = updatedWfs.find((w: any) => (w.name || '').toLowerCase() === targetWorkflowName.toLowerCase());
          if (updatedIngest?.id) {
            fetch(getApiUrl(`/api/v1/workflows/${updatedIngest.id}/execute`), {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
              body: JSON.stringify({ execution_source: 'manual', start: '' }),
            }).catch(() => {});
          }
        } catch {
          /* best effort */
        }
      }
    } catch (err: any) {
      console.error('[Ingest Toggle] Error:', err);
      toast.error(err?.message || 'Failed to update ingest');
    } finally {
      setIngestLoading(false);
    }
  };

  // UNIFIED AUTH TESTING & SAVING
  const handleTestConnectionUnified = useCallback((_appId: string, authId?: string) => {
    // Tests connection with canonical system identifier
    const targetSystemId = appInfo?.name || appName || _appId;
    return handleTestConnection(targetSystemId, authId);
  }, [handleTestConnection, appInfo?.name, appName]);

  const handleSaveAuthUnified = useCallback(async (targetAppId: string, creds: Record<string, string>) => {
    // targetAppId from AppAuthCard is app.objectID (the true catalog UUID!)
    // appName is the display/catalog name
    const canonicalAppId = targetAppId || resolvedAlgoliaId || (appInfo as any)?.id || appName || '';
    const canonicalAppName = appInfo?.name || appName || undefined;
    return handleSaveAuth(canonicalAppId, creds, canonicalAppName);
  }, [handleSaveAuth, resolvedAlgoliaId, appInfo, appName]);

  const isLoadingAll = appLoading || !appInfo?.name;

  // Resolved values for MCP and individual action execution
  const canonicalExecutionAppName = isNameMismatch ? displayName : (appInfo?.name || appName || '');
  const canonicalExecutionAppId = isNameMismatch
    ? (resolvedAlgoliaId || (appInfo as any)?.id || '')
    : (matchingEntries[0]?.app?.id || matchingEntries[0]?.id || resolvedAlgoliaId || (appInfo as any)?.id || appName || '');

  // Publish the active app context for the "Ask about <App>" assistant when rendered as a page
  useEffect(() => {
    if (mode !== 'page' || !open || !appName) return;

    const rawActions = Array.isArray(appInfo?.actions) ? appInfo.actions : [];
    const actions: AppActionSummary[] =
      rawActions.length > 0
        ? rawActions.map((act: any) => ({
            name: String(act?.name || ''),
            label: act?.label ? String(act.label) : undefined,
            description: act?.description ? String(act.description) : undefined,
            category: Array.isArray(act?.category_label)
              ? act.category_label.join(', ')
              : act?.category
              ? String(act.category)
              : undefined,
            parameters: Array.isArray(act?.parameters)
              ? act.parameters.map((p: any) => ({
                  name: String(p?.name || ''),
                  description: p?.description ? String(p.description) : undefined,
                  required: Boolean(p?.required),
                  type: p?.schema?.type ? String(p.schema.type) : undefined,
                }))
              : undefined,
          })).filter((a: AppActionSummary) => Boolean(a.name))
        : getCategorySingulActions(appInfo?.categories).map((sa) => ({
            name: sa.name,
            label: sa.label,
            category: sa.category,
            parameters: sa.fields.map((f) => ({
              name: f.name,
              description: f.value ? `Example: ${f.value}` : undefined,
            })),
          }));

    const authSchema = appInfo?.authentication
      ? {
          type: appInfo.authentication.type,
          required: appInfo.authentication.required,
          parameters: Array.isArray(appInfo.authentication.parameters)
            ? appInfo.authentication.parameters.map((p) => ({
                name: p.name,
                description: p.description,
                example: p.example,
              }))
            : undefined,
        }
      : undefined;

    const effectiveToolName = appInfo?.name || canonicalExecutionAppName || appName;
    const effectiveToolId =
      resolvedAlgoliaId ||
      (appInfo as any)?.id ||
      matchingEntries[0]?.app?.id ||
      matchingEntries[0]?.id ||
      null;

    setActiveAppPromptContext({
      appName: effectiveToolName,
      slug: appName,
      displayName: displayName || effectiveToolName.replace(/_/g, ' '),
      appId: effectiveToolId,
      icon: resolvedImage || undefined,
      description: appInfo?.description || undefined,
      categories: appInfo?.categories && appInfo.categories.length > 0 ? appInfo.categories : undefined,
      appVersion: (appInfo?.app_version || appInfo?.version) as string | undefined,
      generated: typeof appInfo?.generated === 'boolean' ? appInfo.generated : undefined,
      isBuiltIn,
      documentation: appDoc?.markdown || undefined,
      docSourceUrl: appDoc?.meta?.link || undefined,
      actions,
      authentication: authSchema,
      hasValidAuth,
      hasAnyAuth,
      authCount,
      isActivated: effectiveActivated,
      isIngestEnabled,
      targetWorkflowName: targetWorkflowName || undefined,
      mcpEndpoint: `/api/v1/apps/${encodeURIComponent(effectiveToolName)}/mcp`,
    });
  }, [
    mode,
    open,
    appName,
    appInfo,
    canonicalExecutionAppName,
    resolvedAlgoliaId,
    matchingEntries,
    displayName,
    resolvedImage,
    isBuiltIn,
    appDoc,
    hasValidAuth,
    hasAnyAuth,
    authCount,
    effectiveActivated,
    isIngestEnabled,
    targetWorkflowName,
  ]);

  useEffect(() => {
    if (mode !== 'page' || !appName) return;
    return () => {
      clearActiveAppPromptContext(appName);
    };
  }, [mode, appName]);

  const isGeneratedApp = (appInfo as any)?.generated === true;
  const editAppId = (appInfo as any)?.id || resolvedAlgoliaId || '';
  const [fetchedUser, setFetchedUser] = useState<any>(null);
  useEffect(() => {
    if (!isGeneratedApp || userdata || !isAuthenticated) return;
    let cancelled = false;
    fetch(getApiUrl('/api/v1/getinfo'), { credentials: 'include', headers: { ...getAuthHeader() } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled && d) setFetchedUser(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isGeneratedApp, userdata, isAuthenticated]);
  const { url: editUrl, canEdit: canEditApp } = isGeneratedApp && editAppId
    ? getAppEditUrl(appInfo as any, editAppId, userdata || fetchedUser, getShuffleCoreUrl)
    : { url: '', canEdit: false };
  const hideActivateButton = mode === 'drawer' || focusAuthentication || autoActivate || Boolean(onAddToCanvas) || isBuiltIn;

  return (
    <Box
      data-entity-title={mode === 'page' && displayName ? displayName : undefined}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        maxWidth: '100%',
        overflowX: 'clip',
        boxSizing: 'border-box',
        height: mode === 'drawer' ? '100%' : 'auto',
        '& .MuiSkeleton-root': { bgcolor: 'hsl(var(--muted))' },
      }}
    >
      {/* Drawer Header Bar (only rendered in drawer mode) */}
      {mode === 'drawer' && (
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: { xs: 1.5, sm: 2 },
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            borderBottom: '1px solid hsl(var(--border))',
            flexShrink: 0,
          }}
        >
          {resolvedImage && !appLoading && (
            <Box
              component="img"
              src={resolvedImage}
              alt=""
              sx={{ width: 32, height: 32, borderRadius: 1.5, objectFit: 'contain', bgcolor: 'hsl(var(--muted))', flexShrink: 0 }}
            />
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography sx={{ color: 'hsl(var(--foreground))', fontWeight: 700, fontSize: '1rem', lineHeight: 1.2, textTransform: 'capitalize' }}>
                {appLoading ? <Skeleton width={140} /> : displayName}
              </Typography>
              {!appLoading && isNameMismatch && (
                <Chip
                  size="small"
                  label="Mismatch"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    fontWeight: 600,
                    bgcolor: 'hsl(var(--severity-medium) / 0.15)',
                    color: 'hsl(var(--severity-medium))',
                    border: '1px solid hsl(var(--severity-medium) / 0.4)',
                    '& .MuiChip-label': { px: 0.75 },
                  }}
                />
              )}
            </Box>
            <Typography sx={{ color: (configError || (!isBuiltIn && isNameMismatch)) ? 'hsl(var(--severity-medium))' : 'hsl(var(--muted-foreground))', fontSize: '0.75rem' }}>
              {appLoading ? <Skeleton width={100} /> : (configError ? `Error ${configError.status || ''}`.trim() : (isBuiltIn ? 'Built-in app' : (isNameMismatch ? `Unavailable — showing closest catalog match (${displayName})` : (appNotFound ? 'App not found in catalog' : 'App configuration'))))}
            </Typography>
          </Box>
          {editUrl && (
            <Tooltip title={canEditApp ? `Edit ${displayName} in Shuffle Core` : `Fork ${displayName} in Shuffle Core to edit your own copy`}>
              <Button
                component="a"
                href={editUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                size="small"
                sx={{
                  height: 28,
                  minWidth: 0,
                  px: 1.25,
                  textTransform: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  borderRadius: 1.5,
                  color: 'hsl(var(--foreground))',
                  borderColor: 'hsl(var(--border))',
                  flexShrink: 0,
                  '&:hover': { borderColor: 'hsl(var(--primary))', color: 'hsl(var(--primary))', bgcolor: 'hsl(var(--primary) / 0.08)' },
                }}
              >
                Edit
              </Button>
            </Tooltip>
          )}
          {onClose && (
            <IconButton
              size="small"
              onClick={() => {
                onRefresh?.();
                onClose();
              }}
              sx={{ color: 'hsl(var(--muted-foreground))', '&:hover': { color: 'hsl(var(--foreground))' } }}
            >
              <CloseIcon size={16} />
            </IconButton>
          )}
        </Box>
      )}

      {/* Main Content Area */}
      <Box sx={{ flex: 1, width: '100%', minWidth: 0, boxSizing: 'border-box', ...(mode === 'drawer' ? { overflowY: 'auto', overflowX: 'hidden', p: { xs: 2, sm: 3 } } : { p: 0 }) }}>
        {isLoadingAll ? (
          <Box sx={{ '& .MuiSkeleton-root': { bgcolor: 'hsl(var(--muted))' } }}>
            {/* Title Header Card Skeleton */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                p: 2.5,
                mb: 4,
                borderRadius: 3,
                bgcolor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
              }}
            >
              <Skeleton variant="rounded" width={56} height={56} sx={{ borderRadius: '14px', flexShrink: 0 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Skeleton width="45%" height={24} sx={{ mb: 0.75 }} />
                <Box sx={{ display: 'flex', gap: 0.75 }}>
                  <Skeleton variant="rounded" width={72} height={18} sx={{ borderRadius: 999 }} />
                  <Skeleton variant="rounded" width={56} height={18} sx={{ borderRadius: 999 }} />
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                <Skeleton variant="rounded" width={78} height={28} sx={{ borderRadius: 1.5 }} />
                <Skeleton variant="rounded" width={72} height={28} sx={{ borderRadius: 1.5 }} />
              </Box>
            </Box>

            {/* Description Skeleton */}
            <Box sx={{ mb: 4 }}>
              <Skeleton width="100%" height={16} sx={{ mb: 0.75 }} />
              <Skeleton width="92%" height={16} sx={{ mb: 0.75 }} />
              <Skeleton width="68%" height={16} />
            </Box>

            {/* Documentation Card Skeleton */}
            <Box
              sx={{
                px: { xs: 2, sm: 2.5 },
                py: 1.75,
                mb: 4.5,
                borderRadius: 2,
                border: '1px solid hsl(var(--border))',
                bgcolor: 'hsl(var(--card))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Skeleton width={110} height={20} />
                <Skeleton width={64} height={16} />
              </Box>
              <Skeleton width={68} height={18} />
            </Box>

            {/* Related Usecases Skeleton */}
            <Box sx={{ mb: 5 }}>
              <Skeleton width={140} height={22} sx={{ mb: 0.75 }} />
              <Skeleton width="75%" height={16} sx={{ mb: 2.5 }} />
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: mode === 'page'
                    ? { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' }
                    : '1fr',
                  gap: 2,
                }}
              >
                {(mode === 'page' ? [0, 1, 2] : [0, 1]).map((idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: '1px solid hsl(var(--border))',
                      bgcolor: 'hsl(var(--card))',
                    }}
                  >
                    <Skeleton width="65%" height={20} sx={{ mb: 1 }} />
                    <Skeleton width="100%" height={14} sx={{ mb: 0.5 }} />
                    <Skeleton width="85%" height={14} sx={{ mb: 2 }} />
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Skeleton variant="rounded" width={28} height={28} sx={{ borderRadius: 1 }} />
                      <Skeleton variant="rounded" width={28} height={28} sx={{ borderRadius: 1 }} />
                      <Skeleton variant="rounded" width={64} height={24} sx={{ borderRadius: 1, ml: 'auto' }} />
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Authentication / Try MCP / Try Individual Actions Section Skeletons */}
            {[140, 96, 180].map((w, idx) => (
              <Box
                key={idx}
                sx={{
                  px: { xs: 2, sm: 2.5 },
                  py: 1.75,
                  mb: 4.5,
                  borderRadius: 2,
                  border: '1px solid hsl(var(--border))',
                  bgcolor: 'hsl(var(--card))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Skeleton width={w} height={20} />
                <Skeleton width={56} height={18} />
              </Box>
            ))}
          </Box>
        ) : (
          <>
            {configError && (
              <Box
                sx={{
                  mb: 2,
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid hsl(var(--destructive) / 0.4)',
                  bgcolor: 'hsl(var(--destructive) / 0.08)',
                  display: 'flex',
                  gap: 1,
                  alignItems: 'flex-start',
                }}
              >
                <ErrorOutlineIcon size={16} style={{ color: 'hsl(var(--destructive))', marginTop: 2, flexShrink: 0 }} />
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ color: 'hsl(var(--destructive))', fontSize: '0.78rem', fontWeight: 600 }}>
                    {configError.status === 401 ? 'Unauthorized' : configError.status === 403 ? 'Forbidden' : configError.status === 404 ? 'Not found' : 'Failed to load configuration'}
                  </Typography>
                  <Typography sx={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.72rem', mt: 0.25 }}>
                    {configError.message}
                  </Typography>
                </Box>
              </Box>
            )}

            {!isBuiltIn && isNameMismatch && (
              <Alert
                severity="warning"
                icon={<ErrorOutlineIcon size={18} style={{ color: 'hsl(var(--severity-medium))' }} />}
                sx={{
                  mb: 2.5,
                  borderRadius: 2,
                  border: '1px solid hsl(var(--severity-medium) / 0.4)',
                  bgcolor: 'hsl(var(--severity-medium) / 0.08)',
                  color: 'hsl(var(--foreground))',
                  '& .MuiAlert-message': { width: '100%' },
                }}
              >
                <Typography sx={{ fontWeight: 600, fontSize: '0.82rem', mb: 0.25, color: 'hsl(var(--foreground))' }}>
                  App Name Mismatch — Unavailable in Catalog
                </Typography>
                <Typography sx={{ fontSize: '0.76rem', color: 'hsl(var(--muted-foreground))', lineHeight: 1.45 }}>
                  You requested <strong>&ldquo;{(appName || '').replace(/_/g, ' ')}&rdquo;</strong>, but it is not available in the catalog. 
                  Showing the closest match <strong>&ldquo;{displayName}&rdquo;</strong>. Actions and authentication configured here will apply to <strong>{displayName}</strong>.
                </Typography>
              </Alert>
            )}

            {/* App Title Header (on phones the drawer header already shows icon + name) */}
            <Box sx={mode === 'drawer' ? { display: { xs: 'none', sm: 'block' } } : undefined}>
            <AppTitleHeader
              name={displayName}
              mcpAppName={canonicalExecutionAppName}
              stickyTop={mode === 'page' ? (!isAuthenticated ? { xs: 68, sm: 76 } : 8) : 0}
              image={resolvedImage}
              hasValidAuth={hasValidAuth}
              hasAnyAuth={hasAnyAuth}
              isAuthenticated={isAuthenticated}
              categories={appInfo?.categories}
              isActivated={hideActivateButton ? null : effectiveActivated}
              activateLoading={activateLoading}
              onActivateToggle={hideActivateButton ? undefined : () => handleActivateToggle()}
              hideStatusChips
              highlightActivate={autoActivatePulse}
              onAdd={onAddToCanvas && appName ? () => {
                onAddToCanvas({ name: appName, icon: resolvedImage || '', algoliaId: resolvedAlgoliaId });
                onClose?.();
              } : undefined}
              onAuthClick={() => {
                setAuthExpanded(true);
                setGuestAuthExpanded(true);
                document.getElementById('app-auth-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              globalUrl={globalUrl}
              userdata={userdata}
              isLoaded={isLoaded}
              isLoggedIn={isLoggedIn}
              serverside={serverside}
              theme={theme}
              colorMode={colorMode}
            />
            </Box>

            {/* Description (collapsible) */}
            {appInfo?.description && (
              <Box sx={{ mb: 4 }}>
                <CollapsibleDescription description={appInfo.description} />
              </Box>
            )}

            {/* App Documentation (OpenAPI / Python README from /api/v1/docs/{appname}) */}
            {appDoc?.markdown && appDoc.markdown.trim() !== (appInfo?.description || '').trim() && (
              <AppDocumentationSection
                key={`${appDoc.location}:${appInfo?.name || appName || ''}`}
                doc={appDoc}
              />
            )}

            {/* Ingestion & Incident Stats */}
            {isAuthenticated && (isIngestEnabled || (incidentStats && incidentStats.ingested > 0)) && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08 }}>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  mb: 4.5,
                  p: 2.5,
                  borderRadius: 2,
                  border: isIngestEnabled ? '1px solid hsl(var(--severity-low) / 0.4)' : '1px solid hsl(var(--border))',
                  bgcolor: isIngestEnabled ? 'hsl(var(--severity-low) / 0.04)' : 'hsl(var(--muted) / 0.3)',
                  flexWrap: 'wrap',
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      size="small"
                      label={isIngestEnabled ? 'Ingest Active' : 'Ingest Inactive'}
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        fontWeight: 600,
                        bgcolor: isIngestEnabled ? 'hsl(var(--severity-low) / 0.15)' : 'hsl(var(--muted))',
                        color: isIngestEnabled ? 'hsl(var(--severity-low))' : 'hsl(var(--muted-foreground))',
                        border: isIngestEnabled ? '1px solid hsl(var(--severity-low) / 0.3)' : '1px solid hsl(var(--border))',
                        borderRadius: 1,
                      }}
                    />
                    <Typography sx={{ fontSize: '0.74rem', color: 'hsl(var(--muted-foreground))' }}>
                      Target workflow: <strong>{targetWorkflowName}</strong>
                    </Typography>
                  </Box>

                  {incidentStats && incidentStats.ingested > 0 && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: { xs: 0, sm: 'auto' }, pl: { sm: 2 }, borderLeft: { sm: '1px solid hsl(var(--border))' } }}>
                      <Download size={14} style={{ color: 'hsl(var(--primary))' }} />
                      <Box>
                        <Typography sx={{ fontSize: '1.1rem', fontWeight: 700, color: 'hsl(var(--foreground))', lineHeight: 1 }}>
                          {incidentStats.ingested}
                        </Typography>
                        <Typography sx={{ fontSize: '0.65rem', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>
                          Incidents ingested
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  {incidentStats && incidentStats.forwarded > 0 && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 2, borderLeft: '1px solid hsl(var(--border))' }}>
                      <Forward size={14} style={{ color: 'hsl(var(--severity-low))' }} />
                      <Box>
                        <Typography sx={{ fontSize: '1.1rem', fontWeight: 700, color: 'hsl(var(--foreground))', lineHeight: 1 }}>
                          {incidentStats.forwarded}
                        </Typography>
                        <Typography sx={{ fontSize: '0.65rem', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>
                          Forwarded
                        </Typography>
                      </Box>
                    </Box>
                  )}
                </Box>
              </motion.div>
            )}

            {/* Related Usecases */}
            {appName && (
              <AppRelatedUsecases
                appName={appName}
                displayName={displayName}
                categories={appInfo?.categories}
                hasValidAuth={hasValidAuth}
                onNavigateToAuth={() => {
                  setAuthExpanded(true);
                  document.getElementById('app-auth-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                mode={mode}
                theme={theme as any}
                headerAction={isAuthenticated && !onAddToCanvas && isIngestEnabled !== null && isIngestEnabled !== undefined ? (
                  <AppIngestButton
                    name={displayName}
                    isIngestEnabled={isIngestEnabled}
                    ingestLoading={ingestLoading}
                    onIngestToggle={handleToggleIngest}
                  />
                ) : undefined}
              />
            )}

            {/* Authentication Section */}
            {!skipAuthentication && (
              isAuthenticated ? (
                <Box id="app-auth-section" ref={setAuthSectionEl}>
                  <AppAuthSection
                    displayName={displayName}
                    algoliaApp={algoliaApp}
                    resolvedAlgoliaId={resolvedAlgoliaId || (appInfo as any)?.id}
                    authState={authState}
                    expanded={authExpanded}
                    onToggle={() => setAuthExpanded(prev => !prev)}
                    authCount={authCount}
                    isAuthenticated={isAuthenticated}
                    matchingEntries={matchingEntries}
                    onAuthChange={handleAuthChange}
                    onTestConnection={handleTestConnectionUnified}
                    onSaveAuth={handleSaveAuthUnified}
                    onRefreshAuth={refreshAuth}
                    globalUrl={globalUrl}
                    userdata={userdata}
                    isLoaded={isLoaded}
                    isLoggedIn={isLoggedIn}
                    serverside={serverside}
                    theme={theme}
                    colorMode={colorMode}
                  />
                </Box>
              ) : allowGuestLocked ? (
                <Box
                  sx={{
                    mb: 4.5,
                    borderRadius: 2,
                    border: '1px solid hsl(var(--border))',
                    bgcolor: 'hsl(var(--card))',
                    overflow: 'hidden',
                  }}
                  id="app-auth-section"
                  ref={setAuthSectionEl}
                >
                  <Box
                    onClick={() => setGuestAuthExpanded(prev => !prev)}
                    sx={{
                      px: { xs: 2, sm: 2.5 },
                      py: 1.75,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      cursor: 'pointer',
                      borderBottom: guestAuthExpanded ? '1px solid hsl(var(--border))' : 'none',
                      bgcolor: 'hsl(var(--muted) / 0.35)',
                      '&:hover': { bgcolor: 'hsl(var(--muted) / 0.55)' },
                    }}
                  >
                    <Typography sx={{ color: 'hsl(var(--foreground))', fontWeight: 600, fontSize: '0.9rem' }}>
                      Authentication
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: 'hsl(var(--primary))',
                        userSelect: 'none',
                      }}
                    >
                      {guestAuthExpanded ? 'Collapse' : 'Expand'}
                    </Typography>
                  </Box>
                  <Collapse in={guestAuthExpanded}>
                    <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
                      <GuestLockedSection
                        title="Authentication Required"
                        description={`Sign up to connect your ${displayName} credentials and start automating workflows.`}
                        appname={appName || ''}
                      />
                    </Box>
                  </Collapse>
                </Box>
              ) : null
            )}

            {/* MCP Chat + Individual Actions Testing */}
            {isAuthenticated ? (
              <>
                <TryMcpSection
                  appName={canonicalExecutionAppName}
                  displayName={displayName}
                  appIcon={resolvedImage}
                  appId={canonicalExecutionAppId}
                  categories={appInfo?.categories}
                  globalUrl={globalUrl}
                  userdata={userdata}
                  isLoaded={isLoaded}
                  isLoggedIn={isLoggedIn}
                  serverside={serverside}
                  theme={theme}
                  colorMode={colorMode}
                >
                  {showApiCallViewer && (
                    <Box sx={{ mt: 3 }}>
                      <ApiCallViewer
                        config={{
                          method: 'POST',
                          url: `${(API_CONFIG.baseUrl || '').replace(/\/+$/, '')}/api/v1/apps/${encodeURIComponent(canonicalExecutionAppName)}/mcp`,
                          headers: {
                            'Authorization': `Bearer ${API_CONFIG.apiKey || '<your-api-key>'}`,
                            ...(activeOrgId ? { 'Org-Id': activeOrgId } : {}),
                          },
                          body: {
                            jsonrpc: '2.0',
                            id: 'test-mcp-request',
                            method: 'tools/call',
                            params: {
                              tool_name: canonicalExecutionAppName,
                              tool_id: canonicalExecutionAppId,
                              input: { text: '<your-prompt>' },
                            },
                          },
                        }}
                        globalUrl={globalUrl}
                        userdata={userdata}
                        isLoaded={isLoaded}
                        isLoggedIn={isLoggedIn}
                        serverside={serverside}
                        theme={theme}
                        colorMode={colorMode}
                      />
                    </Box>
                  )}
                </TryMcpSection>

                <SingulActionsPreview
                  appName={canonicalExecutionAppName}
                  appIcon={resolvedImage}
                  categories={appInfo?.categories}
                  activeOrgId={activeOrgId || undefined}
                  onAuthenticate={() => {
                    setAuthExpanded(true);
                    document.getElementById('app-auth-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  globalUrl={globalUrl}
                  userdata={userdata}
                  isLoaded={isLoaded}
                  isLoggedIn={isLoggedIn}
                  serverside={serverside}
                  theme={theme}
                  colorMode={colorMode}
                />
              </>
            ) : allowGuestLocked ? (
              <Box
                sx={{
                  mt: 4.5,
                  mb: 4.5,
                  borderRadius: 2,
                  border: '1px solid hsl(var(--border))',
                  bgcolor: 'hsl(var(--card))',
                  overflow: 'hidden',
                }}
              >
                <Box
                  onClick={() => setGuestMcpExpanded(prev => !prev)}
                  sx={{
                    px: { xs: 2, sm: 2.5 },
                    py: 1.75,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    cursor: 'pointer',
                    borderBottom: guestMcpExpanded ? '1px solid hsl(var(--border))' : 'none',
                    bgcolor: 'hsl(var(--muted) / 0.35)',
                    '&:hover': { bgcolor: 'hsl(var(--muted) / 0.55)' },
                  }}
                >
                  <Typography sx={{ color: 'hsl(var(--foreground))', fontWeight: 600, fontSize: '0.9rem' }}>
                    Try MCP
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: 'hsl(var(--primary))',
                      userSelect: 'none',
                    }}
                  >
                    {guestMcpExpanded ? 'Collapse' : 'Expand'}
                  </Typography>
                </Box>
                <Collapse in={guestMcpExpanded}>
                  <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
                    <GuestLockedSection
                      title="AI-Powered Actions"
                      description={`Run automated actions with ${displayName} using natural language. Sign up to try it.`}
                      appname={appName || ''}
                    />
                  </Box>
                </Collapse>
              </Box>
            ) : null}

            {/* Quick Info Summary Cards (Page Mode) */}
            {showQuickInfo && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 }}
              >
                <Divider sx={{ borderColor: 'hsl(var(--border))', my: 4.5 }} />
                <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
                  <Box
                    sx={{
                      flex: 1,
                      minWidth: 200,
                      p: 2.5,
                      borderRadius: 2,
                      backgroundColor: 'hsl(var(--muted) / 0.5)',
                      border: '1px solid hsl(var(--border))',
                    }}
                  >
                    <Typography variant="overline" sx={{ color: 'hsl(var(--muted-foreground))', fontWeight: 600, letterSpacing: 1 }}>
                      Auth Type
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'hsl(var(--foreground))', fontWeight: 500, mt: 0.5, textTransform: 'capitalize' }}>
                      {appInfo?.authentication?.type?.replace(/_/g, ' ') || 'API Key'}
                    </Typography>
                  </Box>

                  {isAuthenticated && (
                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 200,
                        p: 2.5,
                        borderRadius: 2,
                        backgroundColor: 'hsl(var(--muted) / 0.5)',
                        border: '1px solid hsl(var(--border))',
                      }}
                    >
                      <Typography variant="overline" sx={{ color: 'hsl(var(--muted-foreground))', fontWeight: 600, letterSpacing: 1 }}>
                        Configurations
                      </Typography>
                      <Typography variant="body1" sx={{ color: 'hsl(var(--foreground))', fontWeight: 500, mt: 0.5 }}>
                        {authCount} active
                      </Typography>
                    </Box>
                  )}

                </Box>
              </motion.div>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}

import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ShuffleMarkdown from '@/Shuffle-Core/components/Markdown';
import { parseMarkdownSegments } from './docSegments';
import { DocExpandable } from './DocExpandable';
import { DocCurlViewer } from './DocCurlViewer';
import { DocCodeBlock } from './DocCodeBlock';
import {
  enrichOrborusDeployMarkdown,
  useOrborusDeployConfig,
} from '@/lib/orborusDeployCommand';
import { Link, useLocation, useNavigate } from '@/lib/router-compat';
import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Link as MuiLink,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import AgentIcon from '@/Shuffle-Core/components/AgentIcon';
import { AGENT_DRAWER_OPEN_EVENT, isAgentDrawerOpen, openAgentDrawer } from '@/lib/agentDrawer';
import {
  setActiveDocSelectedText,
  truncateDocSelectionPreview,
} from '@/lib/docsPromptContext';
import {
  Clock as ClockIcon,
  Github as GithubIcon,
  RefreshCw as RefreshCwIcon,
} from 'lucide-react';
import { useIsSupport } from '@/hooks/useIsSupport';
import { useAuth } from '@/context/AuthContext';
import { docSlug } from '@/components/docs/remoteDocs';
import PrintDocsDialog from '@/components/docs/PrintDocsDialog';
import { anchorKey, isTocHeading, stripMarkdownInline, safeDecodeURIComponent } from './tocUtils';
import { ComponentErrorBoundary } from '@/components/common/ComponentErrorBoundary';
import {
  resolveProductLink,
  type ShuffleProduct,
} from '@/lib/shuffleUrls';
import { navigateToShuffleCore } from '@/lib/authHandoff';
import { getSessionToken, hasShuffleAuth } from '@/Shuffle-Core/api';
import {
  useDocContent,
  type RemoteDocMeta,
  type Contributor,
  type DocSuggestion,
} from './useDocContent';

// Live demos embedded in an article (agent UI, usecases, monitors, datastore).
// They are fetched only when an article actually contains one.
const DocDynamicComponent = lazy(() =>
  import('./DocDynamicComponents').then((m) => ({ default: m.DocDynamicComponent })),
);

export type { RemoteDocMeta, Contributor, DocSuggestion };

export interface MarkdownRendererProps {
  slug?: string;
  /** API folder to load from (e.g. "legal"); defaults to the main docs folder. */
  folder?: string;
  /** URL prefix for internal links (defaults to /docs). */
  basePath?: string;
  /** SSR-provided markdown/metadata; when present the initial client fetch is skipped. */
  initialContent?: string | null;
  initialMeta?: RemoteDocMeta | null;
  /** Hide read time, contributors and "Edit on GitHub" metadata. Print stays. */
  hideMeta?: boolean;
  /** Primary H1 document title to render at the very top. */
  title?: string | null;
  /** Optional mobile/tablet sticky table of contents component to render before actual content. */
  mobileToc?: React.ReactNode;
  /** Controlled doc content (from useDocContent) */
  content?: string;
  meta?: RemoteDocMeta | null;
  loading?: boolean;
  resetting?: boolean;
  error?: string | null;
  suggestions?: DocSuggestion[];
  suggestLoading?: boolean;
  onResetCache?: () => Promise<void>;
  /** Explicitly set or override the current product ('security' vs 'core' / 'automation'). Defaults to auto-detected. */
  currentProduct?: ShuffleProduct;
}

const normalizeDocPath = (pathname: string, basePath = '/docs') => {
  const match = pathname.match(/(?:^|\/)docs\/([^/]+)$/i);
  if (!match) return pathname;
  const name = match[1].replace(/\.md$/i, '');
  return `${basePath}/${docSlug(name)}`;
};

export const MarkdownRenderer = ({
  slug = 'index',
  folder,
  basePath = '/docs',
  initialContent = null,
  initialMeta = null,
  hideMeta = false,
  title: propTitle,
  mobileToc,
  content: propContent,
  meta: propMeta,
  loading: propLoading,
  resetting: propResetting,
  error: propError,
  suggestions: propSuggestions,
  suggestLoading: propSuggestLoading,
  onResetCache: propOnResetCache,
  currentProduct,
}: MarkdownRendererProps) => {
  const isControlled = propContent !== undefined;

  const hookDoc = useDocContent(
    isControlled
      ? { slug: '', initialContent: '' }
      : { slug, folder, basePath, initialContent, initialMeta },
  );

  const title = propTitle !== undefined ? propTitle : hookDoc.title;
  const rawContent = isControlled ? propContent : hookDoc.content;
  const deferredRawContent = useDeferredValue(rawContent);
  const effectiveRawContent = deferredRawContent || rawContent || '';
  const orborusDeployConfig = useOrborusDeployConfig();
  const content = useMemo(
    () => enrichOrborusDeployMarkdown(effectiveRawContent, orborusDeployConfig),
    [effectiveRawContent, orborusDeployConfig],
  );
  const meta = isControlled ? (propMeta ?? null) : hookDoc.meta;
  const loading = isControlled ? Boolean(propLoading) : hookDoc.loading;
  const resetting = isControlled ? Boolean(propResetting) : hookDoc.resetting;
  const error = isControlled ? (propError ?? null) : hookDoc.error;
  const suggestions = isControlled ? (propSuggestions ?? []) : hookDoc.suggestions;
  const suggestLoading = isControlled ? Boolean(propSuggestLoading) : hookDoc.suggestLoading;
  const handleResetCache = propOnResetCache || hookDoc.handleResetCache;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { hash } = location;
  // Read at click time, so article links do not have to be rebuilt on every address change.
  const locationRef = useRef(location);
  locationRef.current = location;

  // Floating "Ask about X" popover state when user marks/highlights text in documentation
  const [selectionPopup, setSelectionPopup] = useState<{
    text: string;
    preview: string;
    top: number;
    left: number;
    placement: 'above' | 'below';
  } | null>(null);

  const lastSelectionTimestampRef = useRef<number>(0);

  const updateSelectionPopup = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const root = containerRef.current;
    if (!root) {
      setSelectionPopup(null);
      return;
    }

    let rawText = '';
    let rect: DOMRect | null = null;

    // 1. Support selecting text inside editable code block textareas within the doc container
    const activeEl = document.activeElement;
    if (
      activeEl &&
      !root.contains(activeEl) &&
      (activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLInputElement ||
        (activeEl as HTMLElement).isContentEditable)
    ) {
      // User is typing or interacting in an external input (such as the Ask AI sidebar) — ignore
      return;
    }
    // 1. Standard DOM selection inside the documentation container (including Response areas)
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const anchorInRoot = sel.anchorNode ? root.contains(sel.anchorNode) : false;
      const focusInRoot = sel.focusNode ? root.contains(sel.focusNode) : false;
      const commonInRoot = root.contains(range.commonAncestorContainer);
      if (anchorInRoot || focusInRoot || commonInRoot) {
        const domText = sel.toString().trim();
        if (domText.length >= 2) {
          rawText = domText;
          const rangeRect = range.getBoundingClientRect();
          if (rangeRect && (rangeRect.width > 0 || rangeRect.height > 0)) {
            rect = rangeRect;
          } else {
            const clientRects = range.getClientRects();
            if (clientRects.length > 0) {
              rect = clientRects[0];
            }
          }
        }
      }
    }

    // 2. Support selecting text inside editable code block textareas within the doc container
    if (
      !rawText &&
      activeEl &&
      root.contains(activeEl) &&
      (activeEl instanceof HTMLTextAreaElement || activeEl instanceof HTMLInputElement)
    ) {
      const start = activeEl.selectionStart ?? 0;
      const end = activeEl.selectionEnd ?? 0;
      if (end > start) {
        rawText = activeEl.value.slice(start, end).trim();
        rect = activeEl.getBoundingClientRect();
      }
    }

    const clearPopupIfAppropriate = () => {
      // Guard against transient focus/selection shifts right after a valid selection was captured
      // (e.g., when a drag ends adjacent to an execution component's code editor overlay).
      if (Date.now() - lastSelectionTimestampRef.current < 180) {
        return;
      }
      setSelectionPopup((prev) => {
        if (prev && !isAgentDrawerOpen()) {
          setActiveDocSelectedText(null);
        }
        return null;
      });
    };

    if (!rawText || rawText.length < 2 || !rect) {
      clearPopupIfAppropriate();
      return;
    }

    const preview = truncateDocSelectionPreview(rawText, 36);
    if (!preview) {
      setSelectionPopup(null);
      return;
    }

    const viewportW = window.innerWidth || 1200;
    const clampedLeft = Math.min(
      Math.max(rect.left + rect.width / 2, 160),
      Math.max(160, viewportW - 160),
    );
    const placeBelow = rect.top < 88;
    const top = placeBelow ? rect.bottom + 10 : rect.top - 10;

    lastSelectionTimestampRef.current = Date.now();
    setActiveDocSelectedText(rawText);
    setSelectionPopup((prev) => {
      if (
        prev &&
        prev.text === rawText &&
        prev.preview === preview &&
        Math.abs(prev.top - top) < 1 &&
        Math.abs(prev.left - clampedLeft) < 1 &&
        prev.placement === (placeBelow ? 'below' : 'above')
      ) {
        return prev;
      }
      return {
        text: rawText,
        preview,
        top,
        left: clampedLeft,
        placement: placeBelow ? 'below' : 'above',
      };
    });
  }, []);

  const repositionSelectionPopup = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const root = containerRef.current;
    if (!root) return;

    setSelectionPopup((prev) => {
      if (!prev) return null;
      let rect: DOMRect | null = null;
      const activeEl = document.activeElement;
      if (
        activeEl &&
        root.contains(activeEl) &&
        (activeEl instanceof HTMLTextAreaElement || activeEl instanceof HTMLInputElement) &&
        (activeEl.selectionEnd ?? 0) > (activeEl.selectionStart ?? 0)
      ) {
        rect = activeEl.getBoundingClientRect();
      } else {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          const rangeRect = range.getBoundingClientRect();
          if (rangeRect && (rangeRect.width > 0 || rangeRect.height > 0)) {
            rect = rangeRect;
          } else {
            const clientRects = range.getClientRects();
            if (clientRects.length > 0) rect = clientRects[0];
          }
        }
      }
      if (!rect) return prev;
      const viewportW = window.innerWidth || 1200;
      const clampedLeft = Math.min(
        Math.max(rect.left + rect.width / 2, 160),
        Math.max(160, viewportW - 160),
      );
      const placeBelow = rect.top < 88;
      const top = placeBelow ? rect.bottom + 10 : rect.top - 10;
      if (
        Math.abs(prev.top - top) < 1 &&
        Math.abs(prev.left - clampedLeft) < 1 &&
        prev.placement === (placeBelow ? 'below' : 'above')
      ) {
        return prev;
      }
      return {
        ...prev,
        top,
        left: clampedLeft,
        placement: placeBelow ? 'below' : 'above',
      };
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    let rafId: number | null = null;
    const scheduleUpdate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateSelectionPopup();
      });
    };
    const scheduleReposition = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        repositionSelectionPopup();
      });
    };

    const dismissOnDrawerOpen = () => setSelectionPopup(null);

    document.addEventListener('selectionchange', scheduleUpdate);
    document.addEventListener('mouseup', scheduleUpdate);
    document.addEventListener('keyup', scheduleUpdate);
    window.addEventListener('scroll', scheduleReposition, true);
    window.addEventListener('resize', scheduleReposition);
    window.addEventListener(AGENT_DRAWER_OPEN_EVENT, dismissOnDrawerOpen);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.removeEventListener('selectionchange', scheduleUpdate);
      document.removeEventListener('mouseup', scheduleUpdate);
      document.removeEventListener('keyup', scheduleUpdate);
      window.removeEventListener('scroll', scheduleReposition, true);
      window.removeEventListener('resize', scheduleReposition);
      window.removeEventListener(AGENT_DRAWER_OPEN_EVENT, dismissOnDrawerOpen);
    };
  }, [updateSelectionPopup, repositionSelectionPopup]);

  const handleAskAboutSelection = useCallback(() => {
    if (!selectionPopup) return;
    const { text, preview } = selectionPopup;
    setActiveDocSelectedText(text);
    openAgentDrawer('run', {
      source: 'docs-selection',
      headerTitle: `Ask about "${preview}"`,
      title: `How can we help with "${preview}"?`,
      selectedText: text,
      defaultInput: `Explain "${preview}": `,
      resetExecution: true,
    });
    setSelectionPopup(null);
  }, [selectionPopup]);

  const scrollToDocAnchor = useCallback((rawHash: string) => {
    const root = containerRef.current;
    if (!root) return false;
    const target = anchorKey(safeDecodeURIComponent(rawHash.replace(/^#/, '')));
    if (!target) return false;
    const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6')) as HTMLElement[];
    const match = headings.find(
      (heading) =>
        anchorKey(heading.id || '') === target || anchorKey(heading.textContent || '') === target,
    );
    if (!match) return false;
    requestAnimationFrame(() => match.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    return true;
  }, []);

  // Give every heading a stable id, then scroll to the hash target once the
  // markdown has rendered (docs links carry anchors like "#cloud_specific_example").
  useEffect(() => {
    if (loading || !content) return;
    const root = containerRef.current;
    if (!root) return;

    const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6')) as HTMLElement[];
    const seenKeys = new Map<string, number>();

    headings.forEach((heading) => {
      const clean = stripMarkdownInline(heading.textContent || '');
      // If this heading is a TOC heading ("Table of Contents"), hide it completely!
      if (isTocHeading(clean)) {
        heading.style.display = 'none';
        return;
      }
      const baseKey = anchorKey(clean);
      if (baseKey) {
        const count = seenKeys.get(baseKey) || 0;
        seenKeys.set(baseKey, count + 1);
        const key = count === 0 ? baseKey : `${baseKey}_${count}`;
        heading.id = key;
        heading.style.scrollMarginTop = '80px';
      }
    });

    scrollToDocAnchor(hash);
  }, [content, loading, hash, scrollToDocAnchor]);

  const isSupportHook = useIsSupport();
  const { userInfo } = useAuth();
  const isSupport =
    isSupportHook ||
    Boolean((userInfo as any)?.admin || (userInfo as any)?.role === 'admin' || (userInfo as any)?.support);

  const editUrl = useMemo(() => {
    if (meta?.link) return meta.link;
    if (slug && slug !== 'index') {
      return `https://github.com/Shuffle/shuffle.security/blob/main/docs/${slug}.md`;
    }
    return 'https://github.com/Shuffle/shuffle.security';
  }, [meta?.link, slug]);

  const readingTime = useMemo(() => {
    if (meta?.read_time) return meta.read_time;
    const words = (content || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  }, [meta?.read_time, content]);

  const segments = useMemo(() => parseMarkdownSegments(content), [content]);

  const linkComponent = useMemo(
    () => ({
      a: ({ href, children, ...restProps }: any) => {
        // In-page anchors update the URL as well as scrolling. Explicitly
        // scroll too, because selecting the same hash twice does not cause
        // React Router's location state to change.
        if (href?.startsWith('#')) {
          return (
            <a
              href={href}
              onClick={(e) => {
                e.preventDefault();
                const current = locationRef.current;
                navigate(`${current.pathname}${current.search}${href}`);
                scrollToDocAnchor(href);
              }}
              {...restProps}
            >
              {children}
            </a>
          );
        }

        // Reference docs contain a mix of `/docs/name`, `name.md`, and
        // relative `./name.md` links. Route all of those through the SPA
        // and preserve their heading hash.
        if (href) {
          const trimmed = href.trim();
          const isRelativeDoc =
            !/^[a-z][a-z\d+.-]*:/i.test(trimmed) &&
            /(?:^|\/)\.?\.?\/?[^/#?]+\.md(?:$|[?#])/i.test(trimmed);

          // Product-aware link resolution: detects whether current platform is
          // Shuffle Security or Shuffle Core / Automation and resolves paths like
          // /workflows, /workflows/debug, /incidents, /alerts accordingly.
          const resolved = resolveProductLink(trimmed, currentProduct);

          if (resolved.targetProduct === 'doc' || isRelativeDoc) {
            let parsed: URL | null = null;
            try {
              const baseUrl =
                typeof window !== 'undefined' && window.location?.origin
                  ? window.location.href
                  : 'https://shuffle.security/docs';
              parsed = new URL(trimmed, baseUrl);
            } catch {
              parsed = null;
            }

            if (parsed) {
              const isDocsPath = /^\/docs(?:\/|$)/i.test(parsed.pathname);
              const relativeName = parsed.pathname
                .split('/')
                .filter(Boolean)
                .pop()
                ?.replace(/\.md$/i, '');
              const path =
                isRelativeDoc && !isDocsPath && relativeName
                  ? `${basePath}/${docSlug(relativeName)}`
                  : normalizeDocPath(parsed.pathname, basePath);
              return (
                <Link to={`${path}${parsed.search}${parsed.hash}`}>
                  {children}
                </Link>
              );
            }
          }

          // Internal SPA link for the current platform
          if (resolved.isInternal) {
            return <Link to={resolved.url}>{children}</Link>;
          }

          // Cross-platform link (e.g. from Shuffle Security to Shuffle Core) or external
          return (
            <a
              href={resolved.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={async (e) => {
                if (resolved.isCrossDomainToCore && (getSessionToken() || hasShuffleAuth())) {
                  const isNewTab = e.ctrlKey || e.metaKey || e.button === 1;
                  e.preventDefault();
                  await navigateToShuffleCore(resolved.url, {
                    newTab: isNewTab || true,
                  });
                }
              }}
              {...restProps}
            >
              {children}
            </a>
          );
        }

        // External links fallback
        return (
          <a href={href} target="_blank" rel="noopener noreferrer" {...restProps}>
            {children}
          </a>
        );
      },
      pre: ({ children, ...props }: any) => {
        const child: any = Array.isArray(children) ? children[0] : children;
        const raw = child?.props?.children;
        const text = Array.isArray(raw) ? raw.join('') : typeof raw === 'string' ? raw : '';
        const clean = text.replace(/^(?:#[^\r\n]*\r?\n\s*)+/, '').trim();
        const isPipedShellInstaller = /\|\s*(?:sudo\s+)?(?:ba)?sh\b/i.test(clean);
        if (/^(?:\$\s*)?curl(?:\s+|$)/i.test(clean) && !isPipedShellInstaller) {
          return <DocCurlViewer rawCurl={text} />;
        }
        const className: string = child?.props?.className || '';
        const language = /language-([\w-]+)/.exec(className)?.[1] || (isPipedShellInstaller ? 'bash' : undefined);
        return (
          <DocCodeBlock text={text} language={language} {...props}>
            {children}
          </DocCodeBlock>
        );
      },
    }),
    [navigate, scrollToDocAnchor, currentProduct, basePath],
  );

  // The article body is only drawn again when its text or its links change. Other
  // updates to this page (address, selection popover, metadata) reuse it, because
  // parsing a long article again blocks the page for a noticeable moment.
  const renderedSegments = useMemo(
    () =>
      segments.map((segment, idx) => {
        if (segment.type === 'markdown' && segment.content) {
          return (
            <ShuffleMarkdown
              key={`md-${idx}`}
              disableBreaks
              sx={{
                '& p': { mb: 2 },
                '& ul, & ol': { mb: 2.5, pl: { xs: 2.25, sm: 3 } },
                '& li': { mb: 0.75 },
                '& blockquote': { my: 3, '& p': { mb: 1 }, '& p:last-of-type': { mb: 0 } },
                '& img': { maxWidth: '100%', borderRadius: '2px' },
                '& > h2:first-of-type': {
                  mt: idx === 0 ? 0 : { xs: '2.75rem !important', md: '5rem !important' },
                },
                '& h2': {
                  mt: { xs: '2.75rem !important', md: '5rem !important' },
                  mb: 2.5,
                },
              }}
              components={linkComponent}
            >
              {segment.content}
            </ShuffleMarkdown>
          );
        }

        if (segment.type === 'component' && segment.componentName) {
          return (
            <ComponentErrorBoundary
              key={`comp-${idx}-${segment.componentName}`}
              name={`DocComponent-${segment.componentName}`}
              fallback={null}
            >
              <Suspense fallback={null}>
                <DocDynamicComponent
                  name={segment.componentName}
                  props={segment.props || {}}
                />
              </Suspense>
            </ComponentErrorBoundary>
          );
        }

        if (segment.type === 'expandable') {
          return (
            <DocExpandable
              key={`exp-${idx}`}
              title={segment.title || 'Details'}
              content={segment.content}
              defaultOpen={segment.defaultOpen}
              linkComponent={linkComponent}
            />
          );
        }

        return null;
      }),
    [segments, linkComponent],
  );

  const actionButtons = (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: 'auto' }}>
      {isSupport && (
        <Button
          variant="outlined"
          size="small"
          onClick={handleResetCache}
          disabled={resetting || loading}
          startIcon={<RefreshCwIcon size={14} className={resetting ? 'animate-spin' : ''} />}
          sx={{
            textTransform: 'none',
            height: 36,
            borderColor: 'hsl(var(--border))',
            color: 'text.primary',
            '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
          }}
        >
          {resetting ? 'Resetting…' : 'Reset Cache'}
        </Button>
      )}
      <PrintDocsDialog
        slug={slug}
        title={title}
        currentMarkdown={content}
        disabled={loading || resetting}
        folder={folder}
      />
    </Stack>
  );

  if (loading) {
    return (
      <Box
        sx={{
          width: '100%',
          py: 1,
          // The docs theme leaves skeletons transparent, so give them a visible tone here.
          '& .MuiSkeleton-root': { bgcolor: 'hsl(var(--foreground) / 0.09)' },
        }}
      >
        {/* Document Title */}
        {title && (
          <Typography
            component="h1"
            sx={{
              fontSize: { xs: '30px', md: '36px' },
              fontWeight: 600,
              color: 'text.primary',
              mb: 3,
            }}
          >
            {title}
          </Typography>
        )}

        {/* Read-time & Loading Indicator Bar */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 4,
            pb: 3,
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Skeleton variant="text" width={90} height={20} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} sx={{ color: 'primary.main' }} />
            <Typography sx={{ color: 'text.secondary', fontSize: '0.8rem', fontWeight: 500 }}>
              Loading…
            </Typography>
          </Box>
        </Box>

        {/* Paragraph & Subheading Skeletons */}
        <Stack spacing={2.2} sx={{ maxWidth: 820 }}>
          <Skeleton variant="rectangular" height={16} width="95%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="100%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="82%" sx={{ borderRadius: 1 }} />

          <Box sx={{ pt: 3, pb: 0.5 }}>
            <Skeleton variant="rectangular" height={26} width="36%" sx={{ borderRadius: 1 }} />
          </Box>

          <Skeleton variant="rectangular" height={16} width="100%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="92%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="88%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="74%" sx={{ borderRadius: 1 }} />

          <Box sx={{ pt: 3, pb: 0.5 }}>
            <Skeleton variant="rectangular" height={26} width="45%" sx={{ borderRadius: 1 }} />
          </Box>

          <Skeleton variant="rectangular" height={16} width="98%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="90%" sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" height={16} width="65%" sx={{ borderRadius: 1 }} />
        </Stack>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Box sx={{ py: 6, maxWidth: 640, mx: 'auto' }}>
          <Typography sx={{ color: 'text.primary', fontSize: '1.25rem', fontWeight: 600, mb: 1 }}>
            {String(error).startsWith('loadfailed:')
              ? 'This page could not be loaded'
              : String(error).startsWith('offline:')
              ? 'You appear to be offline'
              : 'This documentation page does not exist'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
            {String(error).startsWith('loadfailed:') ? (
              <>
                Loading this page failed, possibly because the network is unavailable. You can read it
                directly on{' '}
                <Box
                  component="a"
                  href={`https://github.com/Shuffle/shuffle-docs/blob/master/docs/${String(error).slice('loadfailed:'.length)}.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: 'primary.main' }}
                >
                  GitHub
                </Box>
                .
              </>
            ) : String(error).startsWith('offline:') ? (
              'This page could not be loaded because the network is unavailable. It will load once you are back online.'
            ) : (
              `We could not find a document for "${slug}". It may have been renamed or moved.`
            )}
          </Typography>

          {(suggestLoading || suggestions.length > 0) && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
                {suggestLoading ? 'Looking for related documentation…' : 'Related documentation'}
              </Typography>

              {suggestLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                  <CircularProgress size={18} />
                </Box>
              ) : (
                <Stack spacing={1}>
                  {suggestions.map((s) => (
                    <Box
                      key={s.path}
                      component={Link}
                      to={s.path}
                      sx={{
                        display: 'block',
                        p: 1.5,
                        borderRadius: 1,
                        border: '1px solid hsl(var(--border))',
                        background: 'hsl(var(--card))',
                        textDecoration: 'none',
                        '&:hover': { borderColor: 'primary.main' },
                      }}
                    >
                      <Typography sx={{ color: 'text.primary', fontWeight: 600, fontSize: '0.9rem' }}>
                        {s.label}
                      </Typography>
                      {s.snippet && (
                        <Typography
                          variant="body2"
                          sx={{
                            color: 'text.secondary',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {s.snippet}
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          )}
        </Box>
      </Box>
    );
  }



  return (
    <Box
      ref={containerRef}
      className="prose dark:prose-invert max-w-none"

      sx={{
        minWidth: 0,
        maxWidth: '100%',
        '& h1': {
          color: 'hsl(var(--foreground))',
          fontSize: { xs: '1.75rem', sm: '2.25rem' },
          fontWeight: 700,
          mb: 3,
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        },
        '& h2': {
          color: 'hsl(var(--foreground))',
          fontSize: { xs: '1.35rem', sm: '1.65rem' },
          fontWeight: 600,
          mt: { xs: '2.75rem !important', md: '5rem !important' },
          mb: 2.5,
          letterSpacing: '-0.015em',
          lineHeight: 1.3,
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        },
        '& h1 + h2': {
          mt: '2rem !important',
        },
        '& h3': {
          color: 'hsl(var(--foreground))',
          fontSize: { xs: '1.125rem', sm: '1.25rem' },
          fontWeight: 600,
          mt: { xs: 3, md: 4 },
          mb: 2,
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        },
        '& h4, & h5, & h6': {
          color: 'hsl(var(--foreground))',
          fontWeight: 600,
          mt: 3,
          mb: 1.5,
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        },
        '& p': {
          color: 'hsl(var(--foreground) / 0.88)',
          lineHeight: 1.8,
          mb: 2,
          overflowWrap: 'break-word',
        },
        '& .not-prose p, & .not-prose .MuiTypography-root': {
          mb: 0,
          mt: 0,
          lineHeight: 1.5,
        },
        '& strong, & b': {
          color: 'hsl(var(--foreground))',
          fontWeight: 600,
        },
        '& em, & i': {
          color: 'inherit',
        },
        '& a:not(.MuiButton-root):not(.MuiChip-root):not(.MuiIconButton-root):not(.MuiButtonBase-root)': {
          color: 'primary.main',
          textDecoration: 'none',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          '&:hover': {
            textDecoration: 'underline',
          },
        },
        '& .MuiButton-contained, & a.MuiButton-contained': {
          color: '#FFFFFF',
          textDecoration: 'none !important',
          '&:hover': {
            color: '#FFFFFF',
            textDecoration: 'none !important',
          },
        },
        '& .MuiButton-root, & a.MuiButton-root': {
          textDecoration: 'none !important',
        },
        '& code': {
          backgroundColor: 'hsl(var(--muted))',
          color: 'hsl(var(--foreground))',
          border: '1px solid hsl(var(--border))',
          px: 0.75,
          py: 0.25,
          borderRadius: 1,
          fontSize: '0.85rem',
          fontWeight: 500,
          fontFamily: "'JetBrains Mono', monospace",
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          '&::before, &::after': {
            content: 'none',
          },
        },
        // Fenced code blocks render through DocCodeBlock (see the `pre`
        // component override below); no generic pre styling here.
        '& ul, & ol': {
          color: 'hsl(var(--foreground) / 0.88)',
          pl: { xs: 2.25, sm: 3 },
          mb: 3,
        },
        '& li': {
          mb: 1,
          color: 'hsl(var(--foreground) / 0.88)',
          overflowWrap: 'break-word',
        },
        '& li::marker': {
          color: 'hsl(var(--muted-foreground))',
        },
        '& .shuffle-md-table-wrap': {
          width: '100%',
          maxWidth: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          mb: 4,
        },
        '& table': {
          width: '100%',
          borderCollapse: 'collapse',
          mb: 0,
        },
        '& th': {
          backgroundColor: 'hsl(var(--muted) / 0.6)',
          borderBottom: '2px solid',
          borderColor: 'hsl(var(--border))',
          p: { xs: 1.25, sm: 1.5, md: 2 },
          fontSize: { xs: '0.8125rem', sm: '0.875rem' },
          textAlign: 'left',
          fontWeight: 600,
          color: 'hsl(var(--foreground))',
          whiteSpace: 'nowrap',
          wordBreak: 'normal',
          overflowWrap: 'normal',
        },
        '& td': {
          borderBottom: '1px solid',
          borderColor: 'hsl(var(--border))',
          p: { xs: 1.25, sm: 1.5, md: 2 },
          fontSize: { xs: '0.8125rem', sm: '0.875rem' },
          color: 'hsl(var(--foreground) / 0.88)',
          wordBreak: 'normal',
          overflowWrap: 'normal',
          '& code': {
            whiteSpace: 'nowrap',
            overflowWrap: 'normal',
            wordBreak: 'normal',
          },
        },
        '& blockquote:not([data-admonition])': {
          border: 'none',
          borderLeft: '3px solid hsl(var(--muted-foreground) / 0.45)',
          bgcolor: 'transparent',
          borderRadius: 0,
          pl: { xs: 2, sm: 2.5 },
          py: 0.25,
          pr: 0,
          ml: 0,
          mr: 0,
          my: 3,
          fontStyle: 'normal',
          color: 'hsl(var(--foreground) / 0.88)',
          '& p::before, & p::after': {
            content: 'none',
          },
          '& p:last-of-type': {
            mb: 0,
          },
        },
        '& hr': {
          border: 'none',
          borderTop: '1px solid',
          borderColor: 'divider',
          my: { xs: 4, md: 6 },
        },
      }}
    >
      {/* 1. # H1 Document Title */}
      {title && (
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: '26px', sm: '30px', md: '36px' },
            fontWeight: 600,
            color: 'text.primary',
            mb: 3,
            overflowWrap: 'break-word',
            wordBreak: 'break-word',
          }}
        >
          {title}
        </Typography>
      )}

      {/* 2a. Desktop Metadata Bar (>= md): read_time, contributors, Edit on GitHub, Reset Cache, Print */}
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        flexWrap="wrap"
        sx={{
          display: { xs: 'none', md: 'flex' },
          mb: 4,
          pb: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
          rowGap: 1.5,
        }}
      >
        {!hideMeta && (
          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary' }}>
            <ClockIcon size={14} />
            <Typography variant="caption" sx={{ fontSize: '0.8125rem' }}>
              {readingTime} min read
            </Typography>
          </Stack>
        )}

        {!hideMeta && meta?.contributors && meta.contributors.length > 0 && (
          <AvatarGroup
            max={6}
            sx={{
              '& .MuiAvatar-root': {
                width: 24,
                height: 24,
                fontSize: '0.7rem',
                border: '1px solid',
                borderColor: 'divider',
              },
            }}
          >
            {meta.contributors.map((c, i) => {
              const handle = c.url?.split('/').filter(Boolean).pop() || c.name || 'contributor';
              const avatar = (
                <Avatar key={c.url || i} src={c.image} alt={handle}>
                  {handle.charAt(0).toUpperCase()}
                </Avatar>
              );
              return (
                <Tooltip key={c.url || i} title={handle} arrow>
                  {c.url ? (
                    <MuiLink
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ display: 'inline-flex' }}
                    >
                      {avatar}
                    </MuiLink>
                  ) : (
                    avatar
                  )}
                </Tooltip>
              );
            })}
          </AvatarGroup>
        )}

        {!hideMeta && editUrl && (
          <Button
            component="a"
            href={editUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            size="small"
            startIcon={<GithubIcon size={14} />}
            sx={{
              textTransform: 'none',
              height: 36,
              px: 1.5,
              fontSize: '0.8125rem',
              borderRadius: 1,
              borderColor: 'hsl(var(--border))',
              color: 'text.primary',
              '&:hover': {
                borderColor: 'primary.main',
                color: 'primary.main',
              },
            }}
          >
            Edit on GitHub
          </Button>
        )}

        {actionButtons}
      </Stack>

      {/* 2b. Mobile Metadata Bar (< md): read_time and Print / Export */}
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        justifyContent="space-between"
        sx={{
          display: { xs: 'flex', md: 'none' },
          mb: 4,
          pb: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {!hideMeta ? (
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              fontSize: '0.85rem',
              fontWeight: 500,
            }}
          >
            {readingTime}m to read
          </Typography>
        ) : (
          <Box />
        )}

        <Stack direction="row" spacing={1} alignItems="center">
          {isSupport && (
            <Button
              variant="outlined"
              size="small"
              onClick={handleResetCache}
              disabled={resetting || loading}
              startIcon={<RefreshCwIcon size={14} className={resetting ? 'animate-spin' : ''} />}
              sx={{
                textTransform: 'none',
                height: 32,
                fontSize: '0.75rem',
                borderColor: 'hsl(var(--border))',
                color: 'text.primary',
                '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
              }}
            >
              {resetting ? 'Resetting…' : 'Reset'}
            </Button>
          )}
          <PrintDocsDialog
            slug={slug}
            title={title}
            currentMarkdown={content}
            disabled={loading || resetting}
            folder={folder}
          />
        </Stack>
      </Stack>

      {/* Mobile / Tablet On this page jumper (< xl) */}
      {mobileToc}

      {/* 3. Actual Content */}
      {renderedSegments}

      {selectionPopup &&
        typeof document !== 'undefined' &&
        createPortal(
          <Box
            sx={{
              position: 'fixed',
              top: selectionPopup.top,
              left: selectionPopup.left,
              transform:
                selectionPopup.placement === 'above'
                  ? 'translate(-50%, -100%)'
                  : 'translate(-50%, 0)',
              zIndex: 1450,
              pointerEvents: 'auto',
            }}
          >
            <ButtonBase
              onMouseDown={(e) => {
                // Keep text selection alive when clicking the popover button
                e.preventDefault();
                e.stopPropagation();
              }}
              onMouseUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={handleAskAboutSelection}
              aria-label={`Ask about ${selectionPopup.preview}`}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 0.75,
                maxWidth: { xs: 280, sm: 360 },
                borderRadius: '9999px',
                bgcolor: 'hsl(var(--card))',
                color: 'hsl(var(--card-foreground))',
                border: '1px solid hsl(var(--primary) / 0.45)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22), 0 2px 6px rgba(0, 0, 0, 0.12)',
                backdropFilter: 'blur(8px)',
                transition: 'all 140ms cubic-bezier(0.4, 0, 0.2, 1)',
                userSelect: 'none',
                '&:hover': {
                  bgcolor: 'hsl(var(--accent))',
                  borderColor: 'hsl(var(--primary))',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.28), 0 3px 8px rgba(0, 0, 0, 0.16)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 22,
                  height: 22,
                  borderRadius: '9999px',
                  bgcolor: 'hsla(var(--primary) / 0.15)',
                  color: 'hsl(var(--primary))',
                  flexShrink: 0,
                }}
              >
                <AgentIcon size={14} />
              </Box>
              <Typography
                sx={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  lineHeight: 1.2,
                  color: 'inherit',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: { xs: 220, sm: 300 },
                }}
              >
                {`Ask about "${selectionPopup.preview}"`}
              </Typography>
            </ButtonBase>
          </Box>,
          document.body,
        )}
    </Box>
  );
};

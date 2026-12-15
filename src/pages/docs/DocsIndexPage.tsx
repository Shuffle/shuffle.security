import { useEffect, useMemo, useState } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { Box, Button, Container, Divider, Drawer, IconButton, TextField, Typography, useMediaQuery } from '@mui/material';
import { X as XIcon } from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { DocsSidebar, toVisibleDocs } from '@/components/docs/DocsSidebar';
import { fetchDocsList, getInitialDocsList, getFallbackDocs, type RemoteDocEntry } from '@/components/docs/remoteDocs';
import { DocsLanding } from '@/Shuffle-Core';
import { useUnifiedSearch } from '@/Shuffle-Core/hooks/useUnifiedSearch';
import { searchResultPresentation } from '@/Shuffle-Core/lib/searchResultPresentation';
import { searchResultIcon } from '@/Shuffle-Core/lib/searchResultIcon';
import { navigateToShuffleCore } from '@/Shuffle-Core/lib/authHandoff';
import { isLocalSearchPath } from '@/lib/localSearchPaths';
import { docsSearchHref } from '@/lib/docsSearch';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useAppDetail } from '@/Shuffle-Core/AppDetailContext';
import UsecaseAlluvialDiagram, { type UsecaseAlluvialDiagramProps } from '@/Shuffle-Core/views/UsecaseAlluvialDiagram';
import { UsecaseDrawer } from '@/components/lazy/drawers';
import { API_CONFIG } from '@/Shuffle-Core/api';
import { openSupportEscalation } from '@/Shuffle-MCPs/supportEscalation';

const docsRoute = getRouteApi('/docs/');

// Documentation chart: which response each kind of source tool is routed to, and the usecase behind each response.
// Email can end up in any of the four.
const DOCS_CHART_OUTCOMES: NonNullable<UsecaseAlluvialDiagramProps['overview']>['outcomes'] = [
  { label: 'Handle Phishing', kinds: ['email'], href: '/usecases/email_case_management_1' },
  { label: 'Isolate host', kinds: ['email', 'incident'], href: '/usecases/case_management_edr_1' },
  { label: 'Patch vulnerability', kinds: ['email', 'vulnerability'], href: '/usecases/asset_management_case_management_vuln_response_1' },
  { label: 'Trigger scan', kinds: ['email', 'vulnerability', 'incident'], href: '/usecases/vulnerability_ingestion_1' },
];
const DOCS_CHART_SOURCES: NonNullable<UsecaseAlluvialDiagramProps['overview']>['sources'] = ['email', 'incident', 'incident', 'vulnerability'];

// Documentation chart width on roomy screens: 100px wider than the chart's built-in default.
const DOCS_CHART_WIDTH = 640;
const DOCS_CHART_SCALE = 1.2;
// Below its full size the chart first gives up its side margins and narrows; with less room than this, the documentation page hides it.
const DOCS_CHART_MIN_SPACE = Math.ceil((DOCS_CHART_WIDTH + 32) * DOCS_CHART_SCALE) - 150;

const linkStyle = { display: 'block', py: 1, color: 'text.primary', textDecoration: 'none', fontSize: 15, overflowWrap: 'anywhere', '&:hover': { color: 'primary.main', textDecoration: 'underline' } };

export default function DocsIndexPage() {
  const { q = '' } = docsRoute.useSearch();
  const isDesktop = useMediaQuery('(min-width:900px)');
  const navigate = docsRoute.useNavigate();
  const themeContext = useTheme();
  const { isAuthenticated, userInfo, isLoading } = useAuth();
  const [activeUsecaseId, setActiveUsecaseId] = useState<string | null>(null);
  const chartOverview = useMemo(() => ({
    sources: DOCS_CHART_SOURCES,
    outcomes: DOCS_CHART_OUTCOMES,
    onNavigate: (href: string) => setActiveUsecaseId(href.slice('/usecases/'.length)),
    // Until the account check answers, the slots show loading placeholders rather than examples that would be swapped out.
    pending: isLoading,
  }), [isLoading]);
  // Its top padding and negative bottom margin make the visible space above and below the chart equal (80px),
  // because the chart keeps unused room under its last row.
  // The chart is centered in the content column at a fixed comfortable width, shrinking to fit phones.
  // The slot is tracked through state so measuring starts whenever it mounts, including after a late load.
  const [chartSlot, setChartSlot] = useState<HTMLDivElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number | undefined>(undefined);
  const [chartScale, setChartScale] = useState(DOCS_CHART_SCALE);
  useEffect(() => {
    if (!chartSlot || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const scale = Math.min(DOCS_CHART_SCALE, chartSlot.clientWidth / 312);
      setChartScale(scale);
      setChartWidth(Math.max(280, Math.min(DOCS_CHART_WIDTH, Math.floor(chartSlot.clientWidth / scale))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(chartSlot);
    return () => observer.disconnect();
  }, [chartSlot]);
  const [docs, setDocs] = useState<RemoteDocEntry[]>(() => getFallbackDocs());
  const [query, setQuery] = useState(q);
  // Follow the address (Back, shared links) without undoing what is being typed.
  useEffect(() => { setQuery((current) => (current.trim() === q ? current : q)); }, [q]);
  // The address carries the search only while there is one, so it can be shared; a blank search leaves no `q`.
  const submitSearch = (term: string, replace = false) => {
    const value = term.trim();
    void navigate({ search: (previous) => ({ ...previous, q: value || undefined }), replace });
  };
  // Typing updates the address shortly afterwards, so the search can be sent to someone else.
  useEffect(() => {
    if (query.trim() === q) return;
    const timer = window.setTimeout(() => submitSearch(query, true), 400);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, q]);
  const { openApp } = useAppDetail();
  const search = useUnifiedSearch(query, { isAuthenticated });
  const searching = search.algoliaLoading || search.correlationsLoading;
  const searchError = search.searchError;
  const results = search.results.flatMap(result => {
    const item = searchResultPresentation(result, { isLocalPath: isLocalSearchPath });
    return item ? [{ ...item, type: result.type, icon: searchResultIcon(result), app: result.type === 'app' ? result.app : null, usecaseId: result.type === 'usecase' ? result.usecase.id : null }] : [];
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setDocs(getInitialDocsList());
    fetchDocsList().then((list) => {
      if (!cancelled && list.length > 0) setDocs(list);
    }).catch(() => { /* Keep built-in topics available when offline. */ });
    return () => { cancelled = true; };
  }, []);
  return (
    <Box className="docs-page-scope" sx={{ minHeight: '100vh', color: 'text.primary' }}>
      <LandingNavbar onMobileMenuClick={() => setMobileOpen(true)} />
      <Box sx={{ height: 64 }} />
      <Drawer
        variant="temporary"
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: { xs: '100%', sm: 320 },
            minWidth: { xs: '100%', sm: 280 },
            maxWidth: '100vw',
            overflowX: 'hidden',
            backgroundColor: 'background.default',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        <Box
          sx={{
            p: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                background: 'linear-gradient(135deg, #FF6600 0%, #FF8533 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Shuffle
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
              Docs
            </Typography>
          </Box>
          <IconButton
            onClick={() => setMobileOpen(false)}
            size="small"
            aria-label="Close menu"
            sx={{ color: 'text.secondary' }}
          >
            <XIcon size={18} />
          </IconButton>
        </Box>
        <Box sx={{ flex: 1, overflowY: 'auto' }}>
          {!isDesktop && <DocsSidebar onNavigate={() => setMobileOpen(false)} activeSlug="overview" />}
        </Box>
        <Box
          sx={{
            p: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 1.25,
            backgroundColor: 'background.paper',
          }}
        >
          {[
            { label: 'Home', to: '/' },
            { label: 'Incidents', to: '/incidents' },
            { label: 'Dashboard', to: '/dashboard' },
            { label: 'AI Agent', to: '/agent' },
            { label: 'Usecases', to: '/usecases' },
            { label: 'Apps', to: '/apps' },
            { label: 'Features', to: '/#features' },
          ].map((item) => (
            <Typography
              key={item.to}
              component={Link}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              sx={{
                fontSize: '0.85rem',
                color: 'text.secondary',
                textDecoration: 'none',
                fontWeight: 500,
                '&:hover': { color: 'primary.main' },
              }}
            >
              {item.label}
            </Typography>
          ))}
        </Box>
      </Drawer>
      <Box component="aside" aria-label="Documentation navigation" sx={{ display: { xs: 'none', md: 'block' }, position: 'fixed', top: 64, left: 0, height: 'calc(100vh - 64px)', width: { md: 260, xl: 280 }, bgcolor: 'background.default' }}>
        {isDesktop && <DocsSidebar activeSlug="overview" />}
      </Box>
      <Box component="main" sx={{ ml: { xs: 0, md: '260px', xl: '280px' }, mr: { xs: 0, md: 'var(--ask-ai-panel-width, 0px)' }, minWidth: 0, transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)', '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}>
        <Container maxWidth={false} sx={{
          maxWidth: 1200,
          py: { xs: 4, md: 6 },
          px: { xs: 2, sm: 3, lg: 5 },
        }}>
          <DocsLanding
            theme={themeContext.resolvedTheme}
            docs={toVisibleDocs(docs)}
            linkComponent={Link}
            hideIllustration
            afterHero={
              <Box ref={setChartSlot} sx={{ width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', containerType: 'inline-size' }}>
              <Box component="section" aria-label="Usecase alluvial chart" sx={{ width: '100%', minWidth: 0, display: 'flex', justifyContent: 'center', pt: `${23 + 30 * (chartScale - 1)}px`, mb: `${-53 - 30 * (chartScale - 1)}px`, [`@container (max-width: ${DOCS_CHART_MIN_SPACE - 1}px)`]: { display: 'none' } }}>
                <Box sx={{ width: chartWidth ?? DOCS_CHART_WIDTH, flexShrink: 0, zoom: chartScale }}>
                  <UsecaseAlluvialDiagram
                    chartWidth={chartWidth ?? DOCS_CHART_WIDTH}
                    sourceCategory="siem"
                    targetCategory="case_management"
                    highlightCategory="siem"
                    isLoggedIn={isAuthenticated}
                    hideAddControls
                    overview={chartOverview}
                  />
                </Box>
              </Box>
              </Box>
            }
            searchSlot={
              <Box component="form" onSubmit={(event) => { event.preventDefault(); submitSearch(query); }}>
                <TextField fullWidth value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find documentation" slotProps={{ htmlInput: { 'aria-label': 'Find documentation' } }} type="search" size="small" sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'hsl(var(--card))' } }} />
              </Box>
            }
            searchResults={query.trim() ? (
              <Box aria-live="polite" aria-busy={searching}>
                <Typography sx={{ fontSize: 14, color: 'text.secondary', mb: 3 }}>
                  {searching ? 'Searching across Shuffle…' : searchError ? 'Some search sources could not be loaded. Available results are shown below.' : `${results.length} results`}
                </Typography>
                {!isAuthenticated && (
                  <Box role="group" aria-label="Signed-out search actions" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
                    <Button
                      variant="outlined"
                      onClick={() => openSupportEscalation({ userdata: userInfo, initialQuestion: query.trim(), entityTitle: 'Documentation search' })}
                      sx={{ height: 36, textTransform: 'none', whiteSpace: 'nowrap' }}
                    >
                      Talk to support
                    </Button>
                    <Button
                      component={Link}
                      to={`/login?view=${encodeURIComponent(docsSearchHref(query))}`}
                      variant="contained"
                      sx={{
                        height: 36,
                        textTransform: 'none',
                        whiteSpace: 'nowrap',
                        // DocsLanding has its own scoped accent; this action uses the site's brand color.
                        bgcolor: themeContext.brandColor || '#FF6600',
                        color: 'hsl(var(--primary-foreground))',
                        '&:hover': { bgcolor: themeContext.brandColor || '#FF6600' },
                      }}
                    >
                      Log in to use agent
                    </Button>
                  </Box>
                )}
                {results.map((item, index) => (
                  <Box key={`${item.kind}:${item.href}`} sx={{ mb: 3 }}>
                    {/* A divider marks where one type of result ends and the next begins. */}
                    {index > 0 && results[index - 1].type !== item.type && <Divider data-testid="search-type-divider" sx={{ mb: 3, borderColor: 'hsl(var(--border))' }} />}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                      {item.icon}
                      <Typography sx={{ fontSize: 12 }}>{item.kind}</Typography>
                    </Box>
                    <Typography component={Link} to={item.href} onClick={(event) => {
                      const plainClick = !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0;
                      // Apps open in the app sidebar so the reader stays on the search results.
                      if (item.app && plainClick) {
                        event.preventDefault();
                        openApp(item.app.name, { appId: item.app.objectID });
                        return;
                      }
                      // Usecases open in the usecase sidebar for the same reason.
                      if (item.usecaseId && plainClick) {
                        event.preventDefault();
                        setActiveUsecaseId(item.usecaseId);
                        return;
                      }
                      if (/^https?:/.test(item.href) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
                        event.preventDefault();
                        navigateToShuffleCore(item.href, { newTab: true });
                      }
                    }} sx={{ ...linkStyle, fontWeight: 600 }}>{item.label}</Typography>
                    {item.description && <Typography sx={{ fontSize: 14, lineHeight: 1.7, color: 'text.secondary', overflowWrap: 'anywhere' }}>{item.description}</Typography>}
                  </Box>
                ))}
                {!searching && !searchError && results.length === 0 && <Typography sx={{ color: 'text.secondary', mb: 2 }}>No results match your search.</Typography>}
                <Button variant="outlined" onClick={() => { setQuery(''); submitSearch(''); }} sx={{ height: 36, whiteSpace: 'nowrap' }}>Clear search</Button>
              </Box>
            ) : undefined}
          />
        </Container>
      </Box>
      <UsecaseDrawer
        open={activeUsecaseId !== null}
        onClose={() => setActiveUsecaseId(null)}
        flowId={activeUsecaseId}
        globalUrl={API_CONFIG.baseUrl}
        userdata={userInfo}
        isLoaded={!isLoading}
        isLoggedIn={isAuthenticated}
        theme={themeContext.resolvedTheme}
      />
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useUnifiedSearch } from '@/Shuffle-Core/hooks/useUnifiedSearch';
import { useSearchParams, useNavigate } from '@/lib/router-compat';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  type AlgoliaSearchApp,
  type DocItem,
  type CorrelationItem,
  type NavResult,
  getShuffleCoreWorkflowUrl,
  type Usecase,
  ACTIVE_USECASE_IDS,
  findWorkflowsForUsecase,
  categoryLabel,
} from '@/Shuffle-Core';
import { navigateToShuffleCore } from '@/lib/authHandoff';
import { UsecaseDrawer } from '@/components/lazy/drawers';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { API_CONFIG } from '@/Shuffle-Core/api';

type SearchCategory = 'all' | 'apps' | 'workflows' | 'usecases' | 'incidents' | 'docs' | 'pages';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const urlTab = searchParams.get('tab') as SearchCategory | null;
  const initialCategory = ((searchParams.get('category') || urlTab) as SearchCategory) || 'all';

  const [inputVal, setInputVal] = useState(urlQuery);
  const [activeCategory, setActiveCategory] = useState<SearchCategory>(initialCategory);
  const navigate = useNavigate();
  const { isAuthenticated, userInfo, isLoading: authLoading } = useAuth();
  const { resolvedTheme } = useTheme();
  // Usecase results open in the usecase sidebar so the reader keeps their search results.
  const [usecaseId, setUsecaseId] = useState<string | null>(null);

  usePageMeta({
    title: urlQuery ? `Search: ${urlQuery}` : 'Search',
    description: 'Unified search across integrations, workflows, incidents, documentation, and system navigation.',
    url: '/search',
    noindex: true,
  });

  // Keep inputVal in sync if URL query changes externally
  useEffect(() => {
    setInputVal(urlQuery);
  }, [urlQuery]);

  const search = useUnifiedSearch(urlQuery);
  const { appResults, docResults, publicWorkflowResults, correlationResults, algoliaLoading, correlationsLoading, allWorkflows } = search;
  const matchedNavItems = search.filteredNavItems;
  const matchedOrgWorkflows = search.matchedOrgWorkflows.map(result => result.workflow);
  const matchedUsecases = search.matchedUsecases.map(result => result.usecase);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleClear = () => {
    setInputVal('');
    setSearchParams({});
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputVal(suggestion);
    setSearchParams({ q: suggestion });
  };

  const totalWorkflowCount = matchedOrgWorkflows.length + publicWorkflowResults.length;
  const totalCount =
    appResults.length +
    docResults.length +
    totalWorkflowCount +
    matchedUsecases.length +
    correlationResults.length +
    matchedNavItems.length;

  const isLoading = algoliaLoading || correlationsLoading;

  // Handlers for clicking results
  const handleAppClick = (app: AlgoliaSearchApp) => {
    navigate(`/apps/${encodeURIComponent(app.objectID)}`);
  };

  const handleUsecaseClick = (usecase: Usecase) => {
    setUsecaseId(usecase.id);
  };

  const handleOrgWorkflowClick = (wf: { id: string }) => {
    navigateToShuffleCore(getShuffleCoreWorkflowUrl(wf.id), { newTab: true });
  };

  const handlePublicWorkflowClick = (wf: { id: string }) => {
    navigateToShuffleCore(getShuffleCoreWorkflowUrl(wf.id), { newTab: true });
  };

  const handleDocClick = (doc: DocItem) => {
    navigate(doc.path || `/docs/${doc.slug}`);
  };

  const handleCorrelationClick = (corr: CorrelationItem) => {
    const incidentRef = corr.ref?.find((r) => r.includes('shuffle-security_incidents'));
    const key = incidentRef
      ? incidentRef.includes('|')
        ? incidentRef.split('|').pop()
        : incidentRef.split('/').pop()
      : corr.key;
    if (key) {
      navigate(`/incidents/${key}`);
    }
  };

  const handleNavClick = (nav: NavResult) => {
    navigate(nav.path);
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">
          Search
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Unified search across integrations, workflows, incidents, documentation, and system navigation.
        </p>
      </div>

      {/* Search Input Bar */}
      <form onSubmit={handleFormSubmit} className="flex gap-2 items-center">
        <div className="relative flex-1">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Search usecases, integrations, workflows, incidents, documentation..."
            className="w-full h-11 px-4 text-sm rounded-md border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
          />
        </div>
        <button
          type="submit"
          className="h-11 px-5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Search
        </button>
        {inputVal && (
          <button
            type="button"
            onClick={handleClear}
            className="h-11 px-4 rounded-md border border-border bg-card text-foreground text-sm font-medium hover:bg-muted transition-colors"
          >
            Clear
          </button>
        )}
      </form>

      {/* Suggestions when query is empty */}
      {!urlQuery.trim() && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="text-sm font-medium text-foreground">Suggested Searches</div>
          <p className="text-xs text-muted-foreground">
            Select a common security operations or integration query to search across the platform:
          </p>
          <div className="flex flex-wrap gap-2">
            {['aws', 'incident', 'slack', 'virustotal', 'cve', 'crowdstrike', 'jira', 'splunk'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleSuggestionClick(term)}
                className="px-3 py-1.5 text-xs font-mono rounded border border-border bg-muted/40 text-foreground hover:bg-muted transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Section */}
      {urlQuery.trim() && (
        <div className="space-y-6">
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('apps')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'apps'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Integrations ({appResults.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('workflows')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'workflows'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Workflows ({totalWorkflowCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('usecases')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'usecases'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Usecases ({matchedUsecases.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('incidents')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'incidents'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Incidents & Correlations ({correlationResults.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('docs')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'docs'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Documentation ({docResults.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('pages')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                activeCategory === 'pages'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card text-foreground hover:bg-muted'
              }`}
            >
              Pages ({matchedNavItems.length})
            </button>
          </div>

          {/* Loading Indicator */}
          {isLoading && (
            <div className="p-4 rounded-md border border-border bg-muted/20 text-xs font-mono text-muted-foreground">
              Searching remote indexes...
            </div>
          )}

          {/* Zero Results State */}
          {!isLoading && totalCount === 0 && (
            <div className="rounded-lg border border-border bg-card p-8 text-center space-y-3">
              <div className="text-base font-semibold text-foreground">
                No results found for &ldquo;{urlQuery}&rdquo;
              </div>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                No matching usecases, integrations, workflows, incidents, documentation, or system pages were found. Check your spelling or try broader terms.
              </p>
            </div>
          )}

          {/* Results Lists */}
          <div className="space-y-6">
            {/* System Navigation Pages */}
            {(activeCategory === 'all' || activeCategory === 'pages') && matchedNavItems.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  System Navigation ({matchedNavItems.length})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {matchedNavItems.map((item) => (
                    <div
                      key={item.path}
                      onClick={() => handleNavClick(item)}
                      className="flex items-center justify-between p-3 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium text-foreground">{item.label}</div>
                        <div className="text-xs font-mono text-muted-foreground">{item.path}</div>
                      </div>
                      <span className="text-xs font-mono px-2 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground">
                        PAGE
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Integrations (Apps) */}
            {(activeCategory === 'all' || activeCategory === 'apps') && appResults.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Integrations ({appResults.length})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {appResults.map((app) => (
                    <div
                      key={app.objectID}
                      onClick={() => handleAppClick(app)}
                      className="p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground capitalize">
                            {app.name.replace(/_/g, ' ')}
                          </span>
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground uppercase flex-shrink-0">
                            APP
                          </span>
                        </div>
                        {app.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {app.description}
                          </p>
                        )}
                      </div>
                      {app.categories?.[0] && (
                        <div className="mt-2.5 pt-2 border-t border-border/60 text-[11px] font-mono text-muted-foreground uppercase">
                          {app.categories[0]}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Workflows (Organization + Community) */}
            {(activeCategory === 'all' || activeCategory === 'workflows') && totalWorkflowCount > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Workflows & Playbooks ({totalWorkflowCount})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {matchedOrgWorkflows.map((wf) => (
                    <div
                      key={wf.id}
                      onClick={() => handleOrgWorkflowClick(wf)}
                      className="p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {wf.name}
                          </span>
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-primary/30 bg-primary/10 text-primary flex-shrink-0">
                            ORGANIZATION
                          </span>
                        </div>
                        {wf.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {wf.description}
                          </p>
                        )}
                      </div>
                      <div className="mt-2 text-[11px] font-mono text-muted-foreground">
                        ID: {wf.id.slice(0, 16)}...
                      </div>
                    </div>
                  ))}

                  {publicWorkflowResults.map((wf) => (
                    <div
                      key={wf.id}
                      onClick={() => handlePublicWorkflowClick(wf)}
                      className="p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {wf.name}
                          </span>
                          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground flex-shrink-0">
                            COMMUNITY
                          </span>
                        </div>
                        {wf.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {wf.description}
                          </p>
                        )}
                      </div>
                      <div className="mt-2 text-[11px] font-mono text-muted-foreground">
                        Template ID: {wf.id.slice(0, 16)}...
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Usecases & Blueprints */}
            {(activeCategory === 'all' || activeCategory === 'usecases') && matchedUsecases.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Usecases & Blueprints ({matchedUsecases.length})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {matchedUsecases.map((u) => {
                    const isEnabled = findWorkflowsForUsecase(u, allWorkflows).length > 0;
                    const isComingSoon = !ACTIVE_USECASE_IDS.includes(u.id);
                    const sourceLabel = categoryLabel(u.source) || u.source;
                    const targetLabel = categoryLabel(u.target) || u.target;

                    return (
                      <div
                        key={u.id}
                        onClick={() => handleUsecaseClick(u)}
                        className="p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {u.label}
                            </span>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {isEnabled ? (
                                <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded border border-[hsl(var(--severity-low)/0.4)] bg-[hsl(var(--severity-low)/0.12)] text-[hsl(var(--severity-low))]">
                                  ACTIVE
                                </span>
                              ) : isComingSoon ? (
                                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[hsl(var(--severity-medium)/0.35)] bg-[hsl(var(--severity-medium)/0.1)] text-[hsl(var(--severity-medium))]">
                                  COMING SOON
                                </span>
                              ) : (
                                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground">
                                  DISABLED
                                </span>
                              )}
                              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground uppercase">
                                USECASE
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>{sourceLabel}</span>
                            <span>&rarr;</span>
                            <span>{targetLabel}</span>
                          </div>
                          {u.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {u.description}
                            </p>
                          )}
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-border/60 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                          <span className="uppercase">{u.phase || 'Ingest'}</span>
                          <span>ID: {u.id}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Incidents & Correlations */}
            {(activeCategory === 'all' || activeCategory === 'incidents') && correlationResults.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Incidents & Correlations ({correlationResults.length})
                </div>
                <div className="space-y-2">
                  {correlationResults.map((corr, idx) => {
                    const refCount = corr.ref?.length || 0;
                    return (
                      <div
                        key={`${corr.key}-${idx}`}
                        onClick={() => handleCorrelationClick(corr)}
                        className="flex items-center justify-between p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all"
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-mono font-medium text-foreground">
                            {corr.key}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {refCount} incident reference{refCount !== 1 ? 's' : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {corr.amount > 1 && (
                            <span className="text-xs font-mono font-semibold text-primary px-1.5 py-0.5 rounded bg-primary/10">
                              x{corr.amount}
                            </span>
                          )}
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground">
                            INCIDENT
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Documentation */}
            {(activeCategory === 'all' || activeCategory === 'docs') && docResults.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Documentation ({docResults.length})
                </div>
                <div className="space-y-2">
                  {docResults.map((doc) => (
                    <div
                      key={doc.slug}
                      onClick={() => handleDocClick(doc)}
                      className="p-3.5 rounded-md border border-border bg-card hover:border-primary/40 hover:bg-muted/30 cursor-pointer transition-all space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {doc.label}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-border bg-muted/50 text-muted-foreground flex-shrink-0">
                          DOCS
                        </span>
                      </div>
                      {doc.snippet && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {doc.snippet}
                        </p>
                      )}
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {doc.path || `/docs/${doc.slug}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <UsecaseDrawer
        open={usecaseId !== null}
        onClose={() => setUsecaseId(null)}
        flowId={usecaseId}
        globalUrl={API_CONFIG.baseUrl}
        userdata={userInfo}
        isLoaded={!authLoading}
        isLoggedIn={isAuthenticated}
        theme={resolvedTheme}
      />
    </div>
  );
}

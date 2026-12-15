import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkflows } from "./useWorkflows";
import { useUsecases } from "./useUsecases";
import { getApiUrl, getAuthHeader } from "../api";
import {
  ACTIVE_USECASE_IDS,
  findWorkflowsForUsecase,
  filterVisibleUsecases,
  categoryLabel,
} from "../config/usecases";
import {
  BASE_NAV_ITEMS,
  getSynonymsForQuery,
  type OrgWorkflowResult,
  type UsecaseResult,
  type NavResult,
  type SearchResult,
} from "../lib/searchModel";
import {
  searchAlgoliaSources,
  searchCorrelationSources,
  type SearchRequestScope,
} from "../lib/searchSources";

function useDebouncedQuery(query: string, delay: number) {
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), delay);
    return () => clearTimeout(timer);
  }, [query, delay]);
  return debounced;
}

/** One search pipeline for discovery and command palette, with independent source loading. */
export function useUnifiedSearch(
  query: string,
  { enableCorrelations = true, enabled = true, isAuthenticated = true } = {},
) {
  const correlationsEnabled = enableCorrelations && isAuthenticated;
  const [scope, setScope] = useState<SearchRequestScope | null>(null);
  // Resolve browser-owned session and region only after hydration, updating the tenant cache key if they change.
  useEffect(() => {
    const next = {
      url: getApiUrl("/api/v2/correlations"),
      headers: getAuthHeader(),
    };
    setScope((previous) =>
      previous &&
      previous.url === next.url &&
      JSON.stringify(previous.headers) === JSON.stringify(next.headers)
        ? previous
        : next,
    );
  });
  const term = query.trim();
  const algoliaTerm = useDebouncedQuery(term, 150);
  const correlationTerm = useDebouncedQuery(term, 300);
  const algolia = useQuery({
    queryKey: ["unified-search", "algolia", algoliaTerm],
    queryFn: () => searchAlgoliaSources(algoliaTerm),
    enabled: enabled && !!algoliaTerm && algoliaTerm === term,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const correlations = useQuery({
    queryKey: [
      "unified-search",
      "correlations",
      scope?.url,
      scope?.headers,
      correlationTerm,
    ],
    queryFn: ({ signal }) =>
      searchCorrelationSources(correlationTerm, signal, scope ?? undefined),
    enabled:
      enabled &&
      !!scope &&
      correlationsEnabled &&
      correlationTerm.length >= 2 &&
      correlationTerm === term,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const { data: allWorkflows = [] } = useWorkflows();
  const appResults =
    algoliaTerm === term ? (algolia.data?.appResults ?? []) : [];
  const docResults =
    algoliaTerm === term ? (algolia.data?.docResults ?? []) : [];
  const publicWorkflowResults =
    algoliaTerm === term ? (algolia.data?.publicWorkflowResults ?? []) : [];
  const correlationResults =
    correlationsEnabled && correlationTerm === term
      ? (correlations.data ?? [])
      : [];
  const algoliaLoading =
    enabled && !!term && (algoliaTerm !== term || algolia.isFetching);
  const correlationsLoading =
    enabled &&
    correlationsEnabled &&
    term.length >= 2 &&
    (correlationTerm !== term || correlations.isFetching);
  // Synchronous filter for local tenant workflows (0ms latency, never blocks UI)
  const matchedOrgWorkflows = useMemo((): OrgWorkflowResult[] => {
    const q = query.trim().toLowerCase();
    if (!q || !isAuthenticated) return [];

    const synonyms = getSynonymsForQuery(q);
    const filtered = allWorkflows.filter((w) => {
      const name = (w.name || "").toLowerCase();
      const desc = (w.description || "").toLowerCase();
      if (name.includes(q) || desc.includes(q)) return true;
      return synonyms.some((syn) => name.includes(syn) || desc.includes(syn));
    });

    return filtered.map((w) => ({ type: "org_workflow", workflow: w }));
  }, [query, allWorkflows, isAuthenticated]);

  // Fetch active usecases from API (with fallback to defaults)
  const { usecases: allUsecases = [] } = useUsecases();

  // Synchronous filter for active usecases with synonyms
  const matchedUsecases = useMemo((): UsecaseResult[] => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const synonyms = getSynonymsForQuery(q);
    // The same catalog rule as the /usecases page, so search never offers a usecase that page does not list.
    const activeUsecases = filterVisibleUsecases(allUsecases, {
      isAuthenticated,
    });

    const filtered = activeUsecases.filter((u) => {
      const label = (u.label || "").toLowerCase();
      const desc = (u.description || "").toLowerCase();
      const agenticDesc = (u.agenticDescription || "").toLowerCase();
      const source = (u.source || "").toLowerCase();
      const target = (u.target || "").toLowerCase();
      const sourceLbl = categoryLabel(u.source).toLowerCase();
      const targetLbl = categoryLabel(u.target).toLowerCase();
      const tags = (u.tags || []).map((t) => t.toLowerCase());
      const autoLabel = (u.automationLabel || "").toLowerCase();

      // Direct search text check
      if (
        label.includes(q) ||
        desc.includes(q) ||
        agenticDesc.includes(q) ||
        source.includes(q) ||
        target.includes(q) ||
        sourceLbl.includes(q) ||
        targetLbl.includes(q) ||
        autoLabel.includes(q) ||
        tags.some((t) => t.includes(q))
      ) {
        return true;
      }

      // Generic keyword checks
      if (
        q === "usecase" ||
        q === "usecases" ||
        q === "use case" ||
        q === "use cases" ||
        q === "blueprint" ||
        q === "blueprints"
      ) {
        return true;
      }

      // Synonym matching
      return synonyms.some(
        (syn) =>
          label.includes(syn) ||
          desc.includes(syn) ||
          agenticDesc.includes(syn) ||
          source.includes(syn) ||
          target.includes(syn) ||
          sourceLbl.includes(syn) ||
          targetLbl.includes(syn) ||
          tags.some((t) => t.includes(syn)),
      );
    });

    return filtered.map((u) => {
      const isEnabled = findWorkflowsForUsecase(u, allWorkflows).length > 0;
      const isComingSoon = !ACTIVE_USECASE_IDS.includes(u.id);
      return {
        type: "usecase",
        usecase: u,
        isEnabled,
        isComingSoon,
      };
    });
  }, [query, allUsecases, allWorkflows, isAuthenticated]);

  // Synchronous filter for Navigation items with synonyms
  const filteredNavItems = useMemo((): NavResult[] => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return BASE_NAV_ITEMS.filter((n) => !n.hiddenUnlessSearched);
    }

    const synonyms = getSynonymsForQuery(q);

    return BASE_NAV_ITEMS.filter((n) => {
      const label = n.label.toLowerCase();
      const path = n.path.toLowerCase();
      if (label.includes(q) || path.includes(q)) return true;
      if (n.keywords?.some((k) => k.includes(q) || q.includes(k))) return true;
      for (const syn of synonyms) {
        if (
          label.includes(syn) ||
          n.keywords?.some((k) => k.includes(syn) || syn.includes(k))
        ) {
          return true;
        }
      }
      return false;
    });
  }, [query]);

  // Direct matches vs other correlations
  const qLower = query.trim().toLowerCase();
  const directMatchCorrelations = useMemo(() => {
    if (!qLower) return [];
    return correlationResults.filter((c) => c.key.toLowerCase() === qLower);
  }, [qLower, correlationResults]);

  const otherCorrelations = useMemo(() => {
    return correlationResults.filter(
      (c) => !directMatchCorrelations.includes(c),
    );
  }, [correlationResults, directMatchCorrelations]);

  // Flattened results for keyboard navigation
  const results: SearchResult[] = useMemo(() => {
    const list: SearchResult[] = [
      // Pages lead, then usecases and documentation, then apps and other content.
      ...filteredNavItems,
      ...matchedUsecases,
      ...docResults.map((d) => ({ type: "doc" as const, doc: d })),
      ...appResults.map((app) => ({ type: "app" as const, app })),
      ...matchedOrgWorkflows,
      ...publicWorkflowResults.map((w) => ({
        type: "public_workflow" as const,
        workflow: w,
      })),
      ...directMatchCorrelations.map((c) => ({
        type: "correlation" as const,
        correlation: c,
      })),
      ...otherCorrelations.map((c) => ({
        type: "correlation" as const,
        correlation: c,
      })),
    ];

    if (query.trim()) {
      list.push({ type: "see_all", query: query.trim() });
    }

    return list;
  }, [
    filteredNavItems,
    matchedOrgWorkflows,
    matchedUsecases,
    publicWorkflowResults,
    appResults,
    docResults,
    directMatchCorrelations,
    otherCorrelations,
    query,
  ]);

  const searchError =
    (algoliaTerm === term &&
      (algolia.isError || !!algolia.data?.errors.length)) ||
    (correlationsEnabled && correlationTerm === term && correlations.isError);
  return {
    results,
    appResults,
    docResults,
    publicWorkflowResults,
    correlationResults,
    filteredNavItems,
    matchedOrgWorkflows,
    matchedUsecases,
    allWorkflows,
    algoliaLoading,
    correlationsLoading,
    searchError,
  };
}

/**
 * SearchDialog — Unified Command Palette search component for Shuffle.
 *
 * Shared between Shuffle Automation (shaffuru / shuffler.io) and Shuffle Security (shuffle.security).
 *
 * Features:
 * - Non-blocking asynchronous searches (Algolia docs/apps/workflows + local workflows cache + correlations).
 * - Domain synonym engine (apps <-> integrations, workflows <-> playbooks, cases <-> alerts/incidents).
 * - Clear badging: Organization private workflows vs Community public templates.
 * - Symmetrical cross-platform routing with graceful auth handoff fallbacks.
 * - Full keyboard navigation (ArrowUp, ArrowDown, Enter, Escape) and global Ctrl+K / SEARCH_OPEN_EVENT.
 * - Strict Shuffle branding: No emojis, clean engineering typography, HSL design tokens.
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { algoliasearch } from 'algoliasearch';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  InputBase,
  CircularProgress,
} from '@mui/material';
import {
  Search as SearchIcon,
  Workflow,
  Braces,
  BookOpen,
  LayoutDashboard,
  Shield,
  HardDrive,
  Bug,
  MonitorCheck,
  SlidersHorizontal,
  FileText,
  Bot,
  Activity,
  AlertTriangle,
  ArrowRight,
  Compass,
  ExternalLink,
} from 'lucide-react';
import {
  getApiUrl,
  getAuthHeader,
  getShuffleCoreUrl,
  getShuffleCoreWorkflowUrl,
  getShuffleSecurityUrl,
} from '../api';
import {
  navigateToShuffleCore,
  navigateToShuffleSecurity,
  isShuffleCoreUrl,
} from '../lib/authHandoff';
import { useWorkflows, type WorkflowSummary } from '../hooks/useWorkflows';
import { useUsecases } from '../hooks/useUsecases';
import {
  type Usecase,
  ACTIVE_USECASE_IDS,
  findWorkflowsForUsecase,
  categoryLabel,
  slugify,
} from '../config/usecases';

import { SEARCH_OPEN_EVENT } from './searchEvents';

export { SEARCH_OPEN_EVENT };

const ALGOLIA_APP_ID = 'JNSS5CFDZZ';
const ALGOLIA_API_KEY = '33e4e3564f4f060e96e0531957bed552';

const algoliaClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_API_KEY);

// Domain synonym dictionary for SecOps and Automation queries
export const SYNONYM_MAP: Record<string, string[]> = {
  // Workflows / Automations / Usecases
  workflow: ['workflow', 'workflows', 'playbook', 'playbooks', 'runbook', 'runbooks', 'flow', 'flows', 'automation', 'automations', 'pipeline', 'usecase', 'usecases'],
  playbook: ['workflow', 'workflows', 'playbook', 'playbooks', 'runbook', 'runbooks', 'flow', 'flows', 'automation', 'automations', 'usecase', 'usecases'],
  runbook: ['workflow', 'workflows', 'playbook', 'playbooks', 'runbook', 'runbooks', 'flow', 'flows', 'automation', 'automations', 'usecase'],
  automation: ['workflow', 'workflows', 'playbook', 'playbooks', 'runbook', 'runbooks', 'flow', 'flows', 'automation', 'automations', 'usecase', 'usecases'],
  usecase: ['usecase', 'usecases', 'blueprint', 'blueprints', 'scenario', 'scenarios', 'solution', 'solutions', 'workflow', 'automation', 'playbook', 'flow'],
  usecases: ['usecase', 'usecases', 'blueprint', 'blueprints', 'scenario', 'scenarios', 'solution', 'solutions', 'workflow', 'automation', 'playbook', 'flow'],
  blueprint: ['usecase', 'usecases', 'blueprint', 'blueprints', 'scenario', 'workflow', 'solution', 'template'],
  scenario: ['usecase', 'usecases', 'blueprint', 'scenario', 'workflow', 'playbook'],
  solution: ['usecase', 'usecases', 'blueprint', 'solution', 'template', 'workflow'],

  // Apps / Integrations
  app: ['app', 'apps', 'integration', 'integrations', 'connector', 'connectors', 'plugin', 'plugins', 'tool', 'tools', 'module'],
  integration: ['app', 'apps', 'integration', 'integrations', 'connector', 'connectors', 'plugin', 'plugins', 'tool', 'tools'],
  connector: ['app', 'apps', 'integration', 'integrations', 'connector', 'connectors', 'plugin', 'plugins', 'tool', 'tools'],
  plugin: ['app', 'apps', 'integration', 'integrations', 'connector', 'connectors', 'plugin', 'plugins', 'tool', 'tools'],

  // Incidents / Alerts / Cases
  incident: ['incident', 'incidents', 'case', 'cases', 'alert', 'alerts', 'ticket', 'tickets', 'issue', 'issues', 'event', 'soar'],
  case: ['incident', 'incidents', 'case', 'cases', 'alert', 'alerts', 'ticket', 'tickets', 'issue', 'issues'],
  alert: ['incident', 'incidents', 'case', 'cases', 'alert', 'alerts', 'ticket', 'tickets', 'issue', 'issues'],
  ticket: ['incident', 'incidents', 'case', 'cases', 'alert', 'alerts', 'ticket', 'tickets', 'issue', 'issues'],

  // Vulnerabilities / CVE
  vulnerability: ['vulnerability', 'vulnerabilities', 'vuln', 'vulns', 'cve', 'cves', 'patch', 'patches', 'advisory'],
  cve: ['vulnerability', 'vulnerabilities', 'vuln', 'vulns', 'cve', 'cves', 'patch', 'patches'],
  patch: ['vulnerability', 'vulnerabilities', 'vuln', 'vulns', 'cve', 'cves', 'patch', 'patches'],

  // Monitors / Sensors / Hosts
  monitor: ['monitor', 'monitors', 'host', 'hosts', 'sensor', 'sensors', 'endpoint', 'endpoints', 'agent', 'device'],
  host: ['monitor', 'monitors', 'host', 'hosts', 'sensor', 'sensors', 'endpoint', 'endpoints'],
  sensor: ['monitor', 'monitors', 'host', 'hosts', 'sensor', 'sensors', 'endpoint', 'endpoints'],
  endpoint: ['monitor', 'monitors', 'host', 'hosts', 'sensor', 'sensors', 'endpoint', 'endpoints'],

  // Agents / AI
  agent: ['agent', 'agents', 'ai', 'subagent', 'subagents', 'bot', 'bots', 'assistant', 'prompt', 'llm'],
  ai: ['agent', 'agents', 'ai', 'subagent', 'subagents', 'bot', 'bots', 'assistant', 'prompt'],
  bot: ['agent', 'agents', 'ai', 'subagent', 'subagents', 'bot', 'bots', 'assistant'],

  // Executions / Audit / Runs
  run: ['run', 'runs', 'execution', 'executions', 'log', 'logs', 'audit', 'history', 'schedule'],
  execution: ['run', 'runs', 'execution', 'executions', 'log', 'logs', 'audit', 'history'],
  audit: ['run', 'runs', 'execution', 'executions', 'log', 'logs', 'audit', 'history'],
  log: ['run', 'runs', 'execution', 'executions', 'log', 'logs', 'audit', 'history'],

  // Storage / Datastore
  storage: ['storage', 'datastore', 'data', 'db', 'database', 'variables', 'vars'],
  datastore: ['storage', 'datastore', 'data', 'db', 'database', 'variables', 'vars'],

  // Docs
  doc: ['doc', 'docs', 'documentation', 'help', 'guide', 'guides', 'manual', 'reference', 'api'],
  documentation: ['doc', 'docs', 'documentation', 'help', 'guide', 'guides', 'manual', 'reference', 'api'],
};

export function getSynonymsForQuery(query: string): string[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const synonyms = new Set<string>();
  for (const word of words) {
    synonyms.add(word);
    if (SYNONYM_MAP[word]) {
      SYNONYM_MAP[word].forEach((syn) => synonyms.add(syn));
    }
  }
  return Array.from(synonyms);
}

export interface AlgoliaSearchApp {
  objectID: string;
  name: string;
  description?: string;
  image_url?: string;
  categories?: string[];
  [key: string]: any;
}

export interface DocItem {
  name: string;
  slug: string;
  label: string;
  path?: string;
  snippet?: string;
}

export interface CorrelationItem {
  key: string;
  amount: number;
  ref: string[];
}

export interface NavResult {
  type: 'nav';
  label: string;
  path: string;
  icon: React.ReactNode;
  group: 'Pages' | 'Security' | 'Automation';
  platform: 'automation' | 'security' | 'both';
  keywords?: string[];
  hiddenUnlessSearched?: boolean;
}

export interface OrgWorkflowResult {
  type: 'org_workflow';
  workflow: WorkflowSummary;
}

export interface PublicWorkflowResult {
  type: 'public_workflow';
  workflow: {
    id: string;
    name: string;
    description?: string;
  };
}

export interface AppResult {
  type: 'app';
  app: AlgoliaSearchApp;
}

export interface DocResult {
  type: 'doc';
  doc: DocItem;
}

export interface CorrelationResult {
  type: 'correlation';
  correlation: CorrelationItem;
}

export interface UsecaseResult {
  type: 'usecase';
  usecase: Usecase;
  isEnabled: boolean;
  isComingSoon: boolean;
}

export interface SeeAllResult {
  type: 'see_all';
  query: string;
}

export type SearchResult =
  | NavResult
  | OrgWorkflowResult
  | PublicWorkflowResult
  | AppResult
  | DocResult
  | CorrelationResult
  | UsecaseResult
  | SeeAllResult;

const NOISE_KEYS = new Set([
  'new', 'in_progress', 'resolved', 'escalated', 'closed', 'open', 'pending',
  'critical', 'high', 'medium', 'low', 'informational', 'info', 'warning', 'error',
  'unknown', 'none', 'null', 'undefined', 'true', 'false',
]);

const docLabel = (name: string) =>
  name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export interface AlgoliaDocHit {
  objectID: string;
  title?: string;
  filename?: string;
  data?: string;
  urlpath?: string;
  _highlightResult?: {
    data?: { value?: string };
  };
}

export const algoliaDocToItem = (hit: AlgoliaDocHit): DocItem | null => {
  const rawPath = typeof hit.urlpath === 'string' ? hit.urlpath.trim() : '';
  const pathWithoutHash = rawPath.split('#')[0];
  const filename = typeof hit.filename === 'string' ? hit.filename.trim() : '';
  const fallbackName = filename.replace(/\.md$/i, '');
  const slug = pathWithoutHash.startsWith('/docs/')
    ? pathWithoutHash.slice('/docs/'.length).replace(/^\/+|\/+$/g, '')
    : pathWithoutHash.startsWith('/articles/')
    ? pathWithoutHash.slice('/articles/'.length).replace(/^\/+|\/+$/g, '')
    : pathWithoutHash.startsWith('/legal/')
    ? pathWithoutHash.slice('/legal/'.length).replace(/^\/+|\/+$/g, '')
    : fallbackName.replace(/[_\s]+/g, '-').toLowerCase();
  if (!slug) return null;

  const highlighted = hit._highlightResult?.data?.value;
  const rawSnippet = typeof highlighted === 'string' && highlighted.trim()
    ? highlighted.replace(/<[^>]+>/g, '')
    : typeof hit.data === 'string' ? hit.data : '';

  const isKnownDocRoute =
    rawPath.startsWith('/docs/') ||
    rawPath.startsWith('/articles/') ||
    rawPath.startsWith('/legal/');

  return {
    name: filename || slug,
    slug,
    label: hit.title?.trim() || docLabel(fallbackName || slug),
    path: isKnownDocRoute ? rawPath : rawPath.startsWith('/') ? rawPath : `/docs/${slug}`,
    snippet: rawSnippet.replace(/\s+/g, ' ').trim().slice(0, 140),
  };
};

export const BASE_NAV_ITEMS: NavResult[] = [
  // Top Pages
  {
    type: 'nav',
    label: 'Dashboard',
    path: '/dashboard',
    icon: <LayoutDashboard size={16} />,
    group: 'Pages',
    platform: 'both',
    keywords: ['home', 'overview', 'stats', 'analytics'],
  },
  {
    type: 'nav',
    label: 'Agents',
    path: '/agents',
    icon: <Bot size={16} />,
    group: 'Pages',
    platform: 'both',
    keywords: ['ai', 'subagents', 'bots', 'assistant', 'prompt'],
  },
  {
    type: 'nav',
    label: 'Usecases',
    path: '/usecases',
    icon: <Activity size={16} />,
    group: 'Pages',
    platform: 'both',
    keywords: ['templates', 'solutions', 'blueprints', 'catalog'],
  },
  {
    type: 'nav',
    label: 'Documentation',
    path: '/docs',
    icon: <BookOpen size={16} />,
    group: 'Pages',
    platform: 'both',
    keywords: ['guide', 'help', 'api', 'manual', 'docs'],
  },
  {
    type: 'nav',
    label: 'UI Preferences',
    path: '/admin/preferences',
    icon: <SlidersHorizontal size={16} />,
    group: 'Pages',
    platform: 'both',
    hiddenUnlessSearched: true,
    keywords: ['settings', 'config', 'theme', 'dark', 'light'],
  },

  // Security Specific
  {
    type: 'nav',
    label: 'Incidents',
    path: '/incidents',
    icon: <AlertTriangle size={16} />,
    group: 'Security',
    platform: 'security',
    keywords: ['cases', 'alerts', 'tickets', 'issues', 'investigation', 'soar'],
  },
  {
    type: 'nav',
    label: 'Vulnerabilities',
    path: '/vulnerabilities',
    icon: <Bug size={16} />,
    group: 'Security',
    platform: 'security',
    keywords: ['cve', 'cves', 'patches', 'advisories', 'findings'],
  },
  {
    type: 'nav',
    label: 'Host Monitors',
    path: '/monitors',
    icon: <MonitorCheck size={16} />,
    group: 'Security',
    platform: 'security',
    keywords: ['sensors', 'hosts', 'endpoints', 'agents', 'devices'],
  },

  // Automation Specific
  {
    type: 'nav',
    label: 'Workflows',
    path: '/workflows',
    icon: <Workflow size={16} />,
    group: 'Automation',
    platform: 'automation',
    keywords: ['playbook', 'playbooks', 'runbook', 'runbooks', 'flows', 'automations', 'pipeline'],
  },
  {
    type: 'nav',
    label: 'Apps',
    path: '/apps',
    icon: <Braces size={16} />,
    group: 'Automation',
    platform: 'automation',
    keywords: ['integrations', 'connectors', 'plugins', 'tools', 'modules'],
  },
  {
    type: 'nav',
    label: 'Storage & Datastore',
    path: '/admin?tab=datastore',
    icon: <HardDrive size={16} />,
    group: 'Automation',
    platform: 'automation',
    keywords: ['database', 'variables', 'vars', 'data', 'store'],
  },
  {
    type: 'nav',
    label: 'Files & Assets',
    path: '/admin?tab=files',
    icon: <FileText size={16} />,
    group: 'Automation',
    platform: 'automation',
    keywords: ['upload', 'attachments', 'assets'],
  },
];

export interface SearchDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hostPlatform?: 'automation' | 'security' | 'auto';
  onNavigate?: (path: string) => void;
  /** Host-owned discovery destination for Enter without a selected result and See all. */
  onSearchSubmit?: (query: string) => void;
  enableCorrelations?: boolean;
  userdata?: any;
  theme?: 'light' | 'dark' | 'auto';
}

export const SearchDialog = ({
  open: controlledOpen,
  onOpenChange,
  hostPlatform = 'auto',
  onNavigate,
  onSearchSubmit,
  enableCorrelations = true,
  userdata,
}: SearchDialogProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen : internalOpen;

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (onOpenChange) {
        onOpenChange(newOpen);
      }
      if (!isControlled) {
        setInternalOpen(newOpen);
      }
    },
    [onOpenChange, isControlled],
  );

  // Global event listener for search:open and Cmd+K / Ctrl+K
  useEffect(() => {
    const handleGlobalOpen = () => handleOpenChange(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleOpenChange(!open);
      }
    };

    window.addEventListener(SEARCH_OPEN_EVENT, handleGlobalOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener(SEARCH_OPEN_EVENT, handleGlobalOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, handleOpenChange]);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(onSearchSubmit ? -1 : 0);

  // Asynchronous result states
  const [appResults, setAppResults] = useState<AlgoliaSearchApp[]>([]);
  const [docResults, setDocResults] = useState<DocItem[]>([]);
  const [publicWorkflowResults, setPublicWorkflowResults] = useState<
    { id: string; name: string; description?: string }[]
  >([]);
  const [correlationResults, setCorrelationResults] = useState<CorrelationItem[]>([]);

  // Loading indicators
  const [algoliaLoading, setAlgoliaLoading] = useState(false);
  const [correlationsLoading, setCorrelationsLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const algoliaDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const corrDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch and cache local tenant workflows (non-blocking in-memory cache)
  const { data: allWorkflows = [] } = useWorkflows();

  // Reset state on open
  useEffect(() => {
    if (open) {
      setQuery('');
      setAppResults([]);
      setDocResults([]);
      setPublicWorkflowResults([]);
      setCorrelationResults([]);
      setSelectedIndex(onSearchSubmit ? -1 : 0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, onSearchSubmit]);

  useEffect(() => {
    setSelectedIndex(onSearchSubmit ? -1 : 0);
  }, [query, onSearchSubmit]);

  // Determine current active platform
  const currentPlatform: 'automation' | 'security' = useMemo(() => {
    if (hostPlatform && hostPlatform !== 'auto') return hostPlatform;
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      if (host === 'shuffle.security' || host.endsWith('.shuffle.security')) {
        return 'security';
      }
      if (host === 'shuffler.io' || host.endsWith('.shuffler.io')) {
        return 'automation';
      }
    }
    return 'security';
  }, [hostPlatform]);

  // Safe client-side navigation
  const safeNavigate = useCallback(
    (path: string) => {
      if (onNavigate) {
        onNavigate(path);
        return;
      }
      if (typeof window !== 'undefined') {
        window.location.href = path;
      }
    },
    [onNavigate],
  );

  // Synchronous filter for local tenant workflows (0ms latency, never blocks UI)
  const matchedOrgWorkflows = useMemo((): OrgWorkflowResult[] => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const synonyms = getSynonymsForQuery(q);
    const filtered = allWorkflows
      .filter((w) => {
        const name = (w.name || '').toLowerCase();
        const desc = (w.description || '').toLowerCase();
        if (name.includes(q) || desc.includes(q)) return true;
        return synonyms.some((syn) => name.includes(syn) || desc.includes(syn));
      })
      .slice(0, 5);

    return filtered.map((w) => ({ type: 'org_workflow', workflow: w }));
  }, [query, allWorkflows]);

  // Fetch active usecases from API (with fallback to defaults)
  const { usecases: allUsecases = [] } = useUsecases();

  // Synchronous filter for active usecases with synonyms
  const matchedUsecases = useMemo((): UsecaseResult[] => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const synonyms = getSynonymsForQuery(q);
    const activeUsecases = allUsecases.filter((u) => u.animated !== false);

    const filtered = activeUsecases
      .filter((u) => {
        const label = (u.label || '').toLowerCase();
        const desc = (u.description || '').toLowerCase();
        const agenticDesc = (u.agenticDescription || '').toLowerCase();
        const source = (u.source || '').toLowerCase();
        const target = (u.target || '').toLowerCase();
        const sourceLbl = categoryLabel(u.source).toLowerCase();
        const targetLbl = categoryLabel(u.target).toLowerCase();
        const tags = (u.tags || []).map((t) => t.toLowerCase());
        const autoLabel = (u.automationLabel || '').toLowerCase();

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
          q === 'usecase' ||
          q === 'usecases' ||
          q === 'use case' ||
          q === 'use cases' ||
          q === 'blueprint' ||
          q === 'blueprints'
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
      })
      .slice(0, 5);

    return filtered.map((u) => {
      const isEnabled = findWorkflowsForUsecase(u, allWorkflows).length > 0;
      const isComingSoon = !ACTIVE_USECASE_IDS.includes(u.id);
      return {
        type: 'usecase',
        usecase: u,
        isEnabled,
        isComingSoon,
      };
    });
  }, [query, allUsecases, allWorkflows]);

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
        if (label.includes(syn) || n.keywords?.some((k) => k.includes(syn) || syn.includes(k))) {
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
    return correlationResults.filter((c) => !directMatchCorrelations.includes(c));
  }, [correlationResults, directMatchCorrelations]);

  // Algolia multi-index query (apps, documentation, community workflows)
  const searchAlgolia = useCallback(async (searchQuery: string) => {
    const q = searchQuery.trim();
    if (!q) {
      setAppResults([]);
      setDocResults([]);
      setPublicWorkflowResults([]);
      setAlgoliaLoading(false);
      return;
    }

    setAlgoliaLoading(true);
    try {
      const [appsSettled, docsSettled, workflowsSettled] = await Promise.allSettled([
        algoliaClient.searchSingleIndex({
          indexName: 'appsearch',
          searchParams: { query: q, hitsPerPage: 6 },
        }),
        algoliaClient.searchSingleIndex({
          indexName: 'documentation',
          searchParams: {
            query: q,
            hitsPerPage: 6,
            attributesToRetrieve: ['title', 'filename', 'data', 'urlpath'],
            attributesToHighlight: ['data'],
            highlightPreTag: '',
            highlightPostTag: '',
          },
        }),
        algoliaClient.searchSingleIndex({
          indexName: 'workflows',
          searchParams: { query: q, hitsPerPage: 5 },
        }),
      ]);

      // 1. Process Apps
      if (appsSettled.status === 'fulfilled') {
        setAppResults((appsSettled.value.hits as AlgoliaSearchApp[]) || []);
      } else {
        setAppResults([]);
      }

      // 2. Process Docs
      if (docsSettled.status === 'fulfilled') {
        const seenDocs = new Set<string>();
        const docs = ((docsSettled.value.hits as unknown as AlgoliaDocHit[]) || [])
          .map(algoliaDocToItem)
          .filter((doc): doc is DocItem => {
            if (!doc) return false;
            const key = doc.name.toLowerCase();
            if (seenDocs.has(key)) return false;
            seenDocs.add(key);
            return true;
          })
          .slice(0, 5);
        setDocResults(docs);
      } else {
        setDocResults([]);
      }

      // 3. Process Public Workflows
      if (workflowsSettled.status === 'fulfilled') {
        const hits = (workflowsSettled.value.hits as any[]) || [];
        const publicList = hits.map((hit) => {
          const rawName = hit.name || hit.title || hit.filename || 'Community Workflow';
          const name = rawName.replace(/_/g, ' ');
          return {
            id: hit.objectID,
            name: name.charAt(0).toUpperCase() + name.slice(1),
            description: hit.description || '',
          };
        });
        setPublicWorkflowResults(publicList);
      } else {
        setPublicWorkflowResults([]);
      }
    } catch {
      setAppResults([]);
      setDocResults([]);
      setPublicWorkflowResults([]);
    } finally {
      setAlgoliaLoading(false);
    }
  }, []);

  // Correlations query (background streaming, non-blocking)
  const searchCorrelations = useCallback(
    async (searchQuery: string) => {
      const q = searchQuery.trim();
      if (!enableCorrelations || !q || q.length < 2) {
        setCorrelationResults([]);
        setCorrelationsLoading(false);
        return;
      }

      setCorrelationsLoading(true);
      try {
        const response = await fetch(getApiUrl('/api/v2/correlations'), {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
          },
          body: JSON.stringify({
            type: 'datastore',
            key: q,
            category: 'shuffle-security_incidents',
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const rawCorrelationData = Array.isArray(data)
            ? data
            : data.correlations || data.data || [];
          const correlationData = Array.isArray(rawCorrelationData) ? rawCorrelationData : [];
          const filtered = correlationData.filter((candidate: any): candidate is CorrelationItem => {
            if (!candidate || typeof candidate !== 'object') return false;
            if (typeof candidate.key !== 'string' || !candidate.key.trim()) return false;
            if (!Array.isArray(candidate.ref) || candidate.ref.length === 0) return false;
            return (
              candidate.ref.some(
                (ref: any) => typeof ref === 'string' && ref.includes('shuffle-security_incidents'),
              ) && !NOISE_KEYS.has(candidate.key.toLowerCase())
            );
          });
          filtered.sort((a, b) => {
            const aCount = a.amount || a.ref?.length || 0;
            const bCount = b.amount || b.ref?.length || 0;
            if (aCount !== bCount) return bCount - aCount;
            return a.key.localeCompare(b.key);
          });
          setCorrelationResults(filtered.slice(0, 6));
        } else {
          setCorrelationResults([]);
        }
      } catch {
        setCorrelationResults([]);
      } finally {
        setCorrelationsLoading(false);
      }
    },
    [enableCorrelations],
  );

  // Debounced execution for network searches
  useEffect(() => {
    if (algoliaDebounceRef.current) clearTimeout(algoliaDebounceRef.current);
    if (corrDebounceRef.current) clearTimeout(corrDebounceRef.current);

    if (!query.trim()) {
      setAppResults([]);
      setDocResults([]);
      setPublicWorkflowResults([]);
      setCorrelationResults([]);
      setAlgoliaLoading(false);
      setCorrelationsLoading(false);
      return;
    }

    algoliaDebounceRef.current = setTimeout(() => searchAlgolia(query), 150);
    corrDebounceRef.current = setTimeout(() => searchCorrelations(query), 300);

    return () => {
      if (algoliaDebounceRef.current) clearTimeout(algoliaDebounceRef.current);
      if (corrDebounceRef.current) clearTimeout(corrDebounceRef.current);
    };
  }, [query, searchAlgolia, searchCorrelations]);

  // Flattened results for keyboard navigation
  const results: SearchResult[] = useMemo(() => {
    const list: SearchResult[] = [
      ...filteredNavItems,
      ...matchedOrgWorkflows,
      ...matchedUsecases,
      ...publicWorkflowResults.map((w) => ({ type: 'public_workflow' as const, workflow: w })),
      ...appResults.map((app) => ({ type: 'app' as const, app })),
      ...docResults.map((d) => ({ type: 'doc' as const, doc: d })),
      ...directMatchCorrelations.map((c) => ({ type: 'correlation' as const, correlation: c })),
      ...otherCorrelations.map((c) => ({ type: 'correlation' as const, correlation: c })),
    ];

    if (query.trim()) {
      list.push({ type: 'see_all', query: query.trim() });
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

  // Dispatch item selection with symmetrical cross-platform handoff
  const handleSelect = useCallback(
    (result: SearchResult) => {
      handleOpenChange(false);

      if (result.type === 'nav') {
        const targetPlatform = result.platform;
        if (targetPlatform === 'both' || targetPlatform === currentPlatform) {
          safeNavigate(result.path);
        } else if (targetPlatform === 'automation') {
          navigateToShuffleCore(result.path, { newTab: true });
        } else if (targetPlatform === 'security') {
          navigateToShuffleSecurity(result.path, { newTab: true });
        }
      } else if (result.type === 'app') {
        safeNavigate(`/apps/${encodeURIComponent(result.app.objectID)}`);
      } else if (result.type === 'usecase') {
        const slug = slugify(result.usecase.label);
        if (currentPlatform === 'security') {
          safeNavigate(`/usecases/${slug}`);
        } else {
          navigateToShuffleSecurity(`/usecases/${slug}`, { newTab: true });
        }
      } else if (result.type === 'org_workflow') {
        if (currentPlatform === 'automation') {
          safeNavigate(`/workflows/${result.workflow.id}`);
        } else {
          navigateToShuffleCore(getShuffleCoreWorkflowUrl(result.workflow.id), { newTab: true });
        }
      } else if (result.type === 'public_workflow') {
        if (currentPlatform === 'automation') {
          safeNavigate(`/workflows/${result.workflow.id}`);
        } else {
          navigateToShuffleCore(getShuffleCoreWorkflowUrl(result.workflow.id), { newTab: true });
        }
      } else if (result.type === 'doc') {
        safeNavigate(result.doc.path || `/docs/${result.doc.slug}`);
      } else if (result.type === 'correlation') {
        const incidentRef = result.correlation.ref?.find((r) =>
          r.includes('shuffle-security_incidents'),
        );
        const key = incidentRef
          ? incidentRef.includes('|')
            ? incidentRef.split('|').pop()
            : incidentRef.split('/').pop()
          : result.correlation.key;
        if (key) {
          if (currentPlatform === 'security') {
            safeNavigate(`/incidents/${key}`);
          } else {
            navigateToShuffleSecurity(`/incidents/${key}`, { newTab: true });
          }
        }
      } else if (result.type === 'see_all') {
        if (onSearchSubmit) onSearchSubmit(result.query);
        else safeNavigate(`/search?q=${encodeURIComponent(result.query)}`);
      }
    },
    [currentPlatform, handleOpenChange, safeNavigate, onSearchSubmit],
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      } else if (query.trim()) {
        handleSelect({ type: 'see_all', query: query.trim() });
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleOpenChange(false);
    }
  };

  const isAnyLoading = algoliaLoading || correlationsLoading;

  return (
    <Dialog
      open={open}
      onClose={() => handleOpenChange(false)}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          background: 'hsl(var(--card))',
          color: 'hsl(var(--foreground))',
          border: '1px solid hsl(var(--border))',
          borderRadius: '12px',
          width: 520,
          maxWidth: 'calc(100vw - 32px)',
          minHeight: 380,
          maxHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
        },
      }}
    >
      <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Search Input Bar */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            px: 2,
            py: 1.5,
            borderBottom: '1px solid hsl(var(--border))',
            gap: 1.5,
            flexShrink: 0,
          }}
        >
          <SearchIcon size={18} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
          <InputBase
            inputRef={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search usecases, workflows, apps, docs, incidents, or jump to page..."
            fullWidth
            autoFocus
            sx={{
              color: 'hsl(var(--foreground))',
              fontSize: '14px',
              fontFamily: 'inherit',
              '& input::placeholder': {
                color: 'hsl(var(--muted-foreground))',
                opacity: 0.8,
              },
            }}
          />
          {isAnyLoading && (
            <CircularProgress size={16} sx={{ color: 'hsl(var(--primary))', flexShrink: 0 }} />
          )}
          <Box
            sx={{
              px: 0.75,
              py: 0.25,
              borderRadius: '4px',
              border: '1px solid hsl(var(--border))',
              background: 'hsl(var(--muted) / 0.3)',
              color: 'hsl(var(--muted-foreground))',
              fontSize: '11px',
              fontFamily: 'monospace',
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            ESC
          </Box>
        </Box>

        {/* Results Container */}
        <Box sx={{ flex: 1, overflowY: 'auto', p: 1 }}>
          {results.length === 0 && !isAnyLoading && (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography sx={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                No results found for &ldquo;{query}&rdquo;
              </Typography>
              <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))', opacity: 0.7, mt: 0.5, display: 'block' }}>
                Try searching for usecases, playbooks, integrations, CVEs, or documentation.
              </Typography>
            </Box>
          )}

          {results.map((item, idx) => {
            const isSelected = idx === selectedIndex;

            // Render Nav Result
            if (item.type === 'nav') {
              const isCrossPlatform =
                item.platform !== 'both' && item.platform !== currentPlatform;
              return (
                <Box
                  key={`nav-${item.path}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Box sx={{ color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center' }}>
                      {item.icon}
                    </Box>
                    <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))' }}>
                      {item.label}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {isCrossPlatform && (
                      <Box
                        sx={{
                          px: 0.75,
                          py: 0.1,
                          borderRadius: '4px',
                          fontSize: 10,
                          fontWeight: 600,
                          border: '1px solid hsl(var(--border))',
                          color: 'hsl(var(--muted-foreground))',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                        }}
                      >
                        {item.platform === 'security' ? 'Security' : 'Automation'}
                        <ExternalLink size={10} />
                      </Box>
                    )}
                    <Typography variant="caption" sx={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>
                      {item.group}
                    </Typography>
                  </Box>
                </Box>
              );
            }

            // Render Usecase Result
            if (item.type === 'usecase') {
              const { usecase, isEnabled, isComingSoon } = item;
              const sourceLabel = categoryLabel(usecase.source) || usecase.source;
              const targetLabel = categoryLabel(usecase.target) || usecase.target;
              return (
                <Box
                  key={`usecase-${usecase.id}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Activity
                      size={16}
                      style={{
                        color: isEnabled ? 'hsl(var(--severity-low))' : 'hsl(var(--muted-foreground))',
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: 'hsl(var(--foreground))',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {usecase.label}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          color: 'hsl(var(--muted-foreground))',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                        }}
                      >
                        <span>{sourceLabel}</span>
                        <span>&rarr;</span>
                        <span>{targetLabel}</span>
                        {usecase.description && <span>&middot; {usecase.description}</span>}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0, ml: 1 }}>
                    <Box
                      sx={{
                        px: 0.75,
                        py: 0.15,
                        borderRadius: '4px',
                        fontSize: 10,
                        fontWeight: 700,
                        border: isEnabled
                          ? '1px solid hsl(var(--severity-low) / 0.4)'
                          : isComingSoon
                            ? '1px solid hsl(var(--severity-medium) / 0.35)'
                            : '1px solid hsl(var(--border))',
                        background: isEnabled
                          ? 'hsl(var(--severity-low) / 0.12)'
                          : isComingSoon
                            ? 'hsl(var(--severity-medium) / 0.1)'
                            : 'hsl(var(--muted) / 0.4)',
                        color: isEnabled
                          ? 'hsl(var(--severity-low))'
                          : isComingSoon
                            ? 'hsl(var(--severity-medium))'
                            : 'hsl(var(--muted-foreground))',
                      }}
                    >
                      {isEnabled ? 'Active' : isComingSoon ? 'Coming Soon' : 'Disabled'}
                    </Box>
                    <Box
                      sx={{
                        px: 0.75,
                        py: 0.15,
                        borderRadius: '4px',
                        fontSize: 10,
                        fontWeight: 600,
                        border: '1px solid hsl(var(--border))',
                        color: 'hsl(var(--muted-foreground))',
                      }}
                    >
                      Usecase
                    </Box>
                  </Box>
                </Box>
              );
            }

            // Render Org Workflow
            if (item.type === 'org_workflow') {
              return (
                <Box
                  key={`org-wf-${item.workflow.id}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Workflow size={16} style={{ color: 'hsl(var(--primary))', flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.workflow.name}
                      </Typography>
                      {item.workflow.description && (
                        <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                          {item.workflow.description}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      fontSize: 10,
                      fontWeight: 700,
                      border: '1px solid hsl(var(--border))',
                      background: 'hsl(var(--muted) / 0.4)',
                      color: 'hsl(var(--foreground))',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    Org
                  </Box>
                </Box>
              );
            }

            // Render Public Workflow Template
            if (item.type === 'public_workflow') {
              return (
                <Box
                  key={`pub-wf-${item.workflow.id}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Compass size={16} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.workflow.name}
                      </Typography>
                      {item.workflow.description && (
                        <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                          {item.workflow.description}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      fontSize: 10,
                      fontWeight: 700,
                      border: '1px solid hsla(var(--primary) / 0.3)',
                      background: 'hsla(var(--primary) / 0.1)',
                      color: 'hsl(var(--primary))',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    Community
                  </Box>
                </Box>
              );
            }

            // Render App / Integration
            if (item.type === 'app') {
              return (
                <Box
                  key={`app-${item.app.objectID}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    {item.app.image_url ? (
                      <Box
                        component="img"
                        src={item.app.image_url}
                        alt=""
                        sx={{ width: 18, height: 18, objectFit: 'contain', flexShrink: 0 }}
                      />
                    ) : (
                      <Braces size={16} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
                    )}
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.app.name}
                      </Typography>
                      {item.app.description && (
                        <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                          {item.app.description}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      fontSize: 10,
                      fontWeight: 600,
                      border: '1px solid hsl(var(--border))',
                      color: 'hsl(var(--muted-foreground))',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    App
                  </Box>
                </Box>
              );
            }

            // Render Doc Result
            if (item.type === 'doc') {
              return (
                <Box
                  key={`doc-${item.doc.slug}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <BookOpen size={16} style={{ color: 'hsl(var(--muted-foreground))', flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.doc.label}
                      </Typography>
                      {item.doc.snippet && (
                        <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                          {item.doc.snippet}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      fontSize: 10,
                      fontWeight: 600,
                      border: '1px solid hsl(var(--border))',
                      color: 'hsl(var(--muted-foreground))',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    Doc
                  </Box>
                </Box>
              );
            }

            // Render Correlation Result
            if (item.type === 'correlation') {
              return (
                <Box
                  key={`corr-${item.correlation.key}-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    border: isSelected ? '1px solid hsl(var(--accent) / 0.4)' : '1px solid transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Shield size={16} style={{ color: 'hsl(var(--primary))', flexShrink: 0 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                        {item.correlation.key}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'hsl(var(--muted-foreground))' }}>
                        Matches {item.correlation.amount} incident{item.correlation.amount === 1 ? '' : 's'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      fontSize: 10,
                      fontWeight: 700,
                      border: '1px solid hsla(var(--destructive) / 0.3)',
                      background: 'hsla(var(--destructive) / 0.1)',
                      color: 'hsl(var(--destructive))',
                      flexShrink: 0,
                      ml: 1,
                    }}
                  >
                    Incident
                  </Box>
                </Box>
              );
            }

            // Render See All Results
            if (item.type === 'see_all') {
              return (
                <Box
                  key={`see-all-${idx}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1.25,
                    mt: 1,
                    borderRadius: '8px',
                    cursor: 'pointer',
                    borderTop: '1px solid hsl(var(--border))',
                    background: isSelected ? 'hsl(var(--accent) / 0.15)' : 'transparent',
                    transition: 'all 0.1s ease',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <SearchIcon size={14} style={{ color: 'hsl(var(--primary))' }} />
                    <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'hsl(var(--primary))' }}>
                      Search all results for &ldquo;{item.query}&rdquo;
                    </Typography>
                  </Box>
                  <ArrowRight size={14} style={{ color: 'hsl(var(--primary))' }} />
                </Box>
              );
            }

            return null;
          })}
        </Box>

        {/* Footer shortcuts */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1,
            borderTop: '1px solid hsl(var(--border))',
            background: 'hsl(var(--muted) / 0.2)',
            flexShrink: 0,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box sx={{ px: 0.5, py: 0.1, borderRadius: '3px', border: '1px solid hsl(var(--border))', fontSize: 10, fontFamily: 'monospace' }}>↑</Box>
              <Box sx={{ px: 0.5, py: 0.1, borderRadius: '3px', border: '1px solid hsl(var(--border))', fontSize: 10, fontFamily: 'monospace' }}>↓</Box>
              <Typography variant="caption" sx={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>Navigate</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box sx={{ px: 0.5, py: 0.1, borderRadius: '3px', border: '1px solid hsl(var(--border))', fontSize: 10, fontFamily: 'monospace' }}>↵</Box>
              <Typography variant="caption" sx={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>Select</Typography>
            </Box>
          </Box>
          <Typography variant="caption" sx={{ fontSize: 11, color: 'hsl(var(--muted-foreground))' }}>
            Shuffle Unified Search
          </Typography>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default SearchDialog;

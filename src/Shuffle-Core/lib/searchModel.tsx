import React from "react";
import {
  Workflow,
  Braces,
  BookOpen,
  LayoutDashboard,
  HardDrive,
  Bug,
  MonitorCheck,
  SlidersHorizontal,
  FileText,
  Bot,
  Activity,
  AlertTriangle,
} from "lucide-react";
import type { WorkflowSummary } from "../hooks/useWorkflows";
import type { Usecase } from "../config/usecases";

// Domain synonym dictionary for SecOps and Automation queries
export const SYNONYM_MAP: Record<string, string[]> = {
  // Workflows / Automations / Usecases
  workflow: [
    "workflow",
    "workflows",
    "playbook",
    "playbooks",
    "runbook",
    "runbooks",
    "flow",
    "flows",
    "automation",
    "automations",
    "pipeline",
    "usecase",
    "usecases",
  ],
  playbook: [
    "workflow",
    "workflows",
    "playbook",
    "playbooks",
    "runbook",
    "runbooks",
    "flow",
    "flows",
    "automation",
    "automations",
    "usecase",
    "usecases",
  ],
  runbook: [
    "workflow",
    "workflows",
    "playbook",
    "playbooks",
    "runbook",
    "runbooks",
    "flow",
    "flows",
    "automation",
    "automations",
    "usecase",
  ],
  automation: [
    "workflow",
    "workflows",
    "playbook",
    "playbooks",
    "runbook",
    "runbooks",
    "flow",
    "flows",
    "automation",
    "automations",
    "usecase",
    "usecases",
  ],
  usecase: [
    "usecase",
    "usecases",
    "blueprint",
    "blueprints",
    "scenario",
    "scenarios",
    "solution",
    "solutions",
    "workflow",
    "automation",
    "playbook",
    "flow",
  ],
  usecases: [
    "usecase",
    "usecases",
    "blueprint",
    "blueprints",
    "scenario",
    "scenarios",
    "solution",
    "solutions",
    "workflow",
    "automation",
    "playbook",
    "flow",
  ],
  blueprint: [
    "usecase",
    "usecases",
    "blueprint",
    "blueprints",
    "scenario",
    "workflow",
    "solution",
    "template",
  ],
  scenario: [
    "usecase",
    "usecases",
    "blueprint",
    "scenario",
    "workflow",
    "playbook",
  ],
  solution: [
    "usecase",
    "usecases",
    "blueprint",
    "solution",
    "template",
    "workflow",
  ],

  // Apps / Integrations
  app: [
    "app",
    "apps",
    "integration",
    "integrations",
    "connector",
    "connectors",
    "plugin",
    "plugins",
    "tool",
    "tools",
    "module",
  ],
  integration: [
    "app",
    "apps",
    "integration",
    "integrations",
    "connector",
    "connectors",
    "plugin",
    "plugins",
    "tool",
    "tools",
  ],
  connector: [
    "app",
    "apps",
    "integration",
    "integrations",
    "connector",
    "connectors",
    "plugin",
    "plugins",
    "tool",
    "tools",
  ],
  plugin: [
    "app",
    "apps",
    "integration",
    "integrations",
    "connector",
    "connectors",
    "plugin",
    "plugins",
    "tool",
    "tools",
  ],

  // Incidents / Alerts / Cases
  incident: [
    "incident",
    "incidents",
    "case",
    "cases",
    "alert",
    "alerts",
    "ticket",
    "tickets",
    "issue",
    "issues",
    "event",
    "soar",
  ],
  case: [
    "incident",
    "incidents",
    "case",
    "cases",
    "alert",
    "alerts",
    "ticket",
    "tickets",
    "issue",
    "issues",
  ],
  alert: [
    "incident",
    "incidents",
    "case",
    "cases",
    "alert",
    "alerts",
    "ticket",
    "tickets",
    "issue",
    "issues",
  ],
  ticket: [
    "incident",
    "incidents",
    "case",
    "cases",
    "alert",
    "alerts",
    "ticket",
    "tickets",
    "issue",
    "issues",
  ],

  // Vulnerabilities / CVE
  vulnerability: [
    "vulnerability",
    "vulnerabilities",
    "vuln",
    "vulns",
    "cve",
    "cves",
    "patch",
    "patches",
    "advisory",
  ],
  cve: [
    "vulnerability",
    "vulnerabilities",
    "vuln",
    "vulns",
    "cve",
    "cves",
    "patch",
    "patches",
  ],
  patch: [
    "vulnerability",
    "vulnerabilities",
    "vuln",
    "vulns",
    "cve",
    "cves",
    "patch",
    "patches",
  ],

  // Monitors / Sensors / Hosts
  monitor: [
    "monitor",
    "monitors",
    "host",
    "hosts",
    "sensor",
    "sensors",
    "endpoint",
    "endpoints",
    "agent",
    "device",
  ],
  host: [
    "monitor",
    "monitors",
    "host",
    "hosts",
    "sensor",
    "sensors",
    "endpoint",
    "endpoints",
  ],
  sensor: [
    "monitor",
    "monitors",
    "host",
    "hosts",
    "sensor",
    "sensors",
    "endpoint",
    "endpoints",
  ],
  endpoint: [
    "monitor",
    "monitors",
    "host",
    "hosts",
    "sensor",
    "sensors",
    "endpoint",
    "endpoints",
  ],

  // Agents / AI
  agent: [
    "agent",
    "agents",
    "ai",
    "subagent",
    "subagents",
    "bot",
    "bots",
    "assistant",
    "prompt",
    "llm",
  ],
  ai: [
    "agent",
    "agents",
    "ai",
    "subagent",
    "subagents",
    "bot",
    "bots",
    "assistant",
    "prompt",
  ],
  bot: [
    "agent",
    "agents",
    "ai",
    "subagent",
    "subagents",
    "bot",
    "bots",
    "assistant",
  ],

  // Executions / Audit / Runs
  run: [
    "run",
    "runs",
    "execution",
    "executions",
    "log",
    "logs",
    "audit",
    "history",
    "schedule",
  ],
  execution: [
    "run",
    "runs",
    "execution",
    "executions",
    "log",
    "logs",
    "audit",
    "history",
  ],
  audit: [
    "run",
    "runs",
    "execution",
    "executions",
    "log",
    "logs",
    "audit",
    "history",
  ],
  log: [
    "run",
    "runs",
    "execution",
    "executions",
    "log",
    "logs",
    "audit",
    "history",
  ],

  // Storage / Datastore
  storage: [
    "storage",
    "datastore",
    "data",
    "db",
    "database",
    "variables",
    "vars",
  ],
  datastore: [
    "storage",
    "datastore",
    "data",
    "db",
    "database",
    "variables",
    "vars",
  ],

  // Docs
  doc: [
    "doc",
    "docs",
    "documentation",
    "help",
    "guide",
    "guides",
    "manual",
    "reference",
    "api",
  ],
  documentation: [
    "doc",
    "docs",
    "documentation",
    "help",
    "guide",
    "guides",
    "manual",
    "reference",
    "api",
  ],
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
  type: "nav";
  label: string;
  path: string;
  icon: React.ReactNode;
  group: "Pages" | "Security" | "Automation";
  platform: "automation" | "security" | "both";
  keywords?: string[];
  hiddenUnlessSearched?: boolean;
}

export interface OrgWorkflowResult {
  type: "org_workflow";
  workflow: WorkflowSummary;
}

export interface PublicWorkflowResult {
  type: "public_workflow";
  workflow: {
    id: string;
    name: string;
    description?: string;
  };
}

export interface AppResult {
  type: "app";
  app: AlgoliaSearchApp;
}

export interface DocResult {
  type: "doc";
  doc: DocItem;
}

export interface CorrelationResult {
  type: "correlation";
  correlation: CorrelationItem;
}

export interface UsecaseResult {
  type: "usecase";
  usecase: Usecase;
  isEnabled: boolean;
  isComingSoon: boolean;
}

export interface SeeAllResult {
  type: "see_all";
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

export const NOISE_KEYS = new Set([
  "new",
  "in_progress",
  "resolved",
  "escalated",
  "closed",
  "open",
  "pending",
  "critical",
  "high",
  "medium",
  "low",
  "informational",
  "info",
  "warning",
  "error",
  "unknown",
  "none",
  "null",
  "undefined",
  "true",
  "false",
]);

const docLabel = (name: string) =>
  name.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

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
  const rawPath = typeof hit.urlpath === "string" ? hit.urlpath.trim() : "";
  const pathWithoutHash = rawPath.split("#")[0];
  const filename = typeof hit.filename === "string" ? hit.filename.trim() : "";
  const fallbackName = filename.replace(/\.md$/i, "");
  const slug = pathWithoutHash.startsWith("/docs/")
    ? pathWithoutHash.slice("/docs/".length).replace(/^\/+|\/+$/g, "")
    : pathWithoutHash.startsWith("/articles/")
      ? pathWithoutHash.slice("/articles/".length).replace(/^\/+|\/+$/g, "")
      : pathWithoutHash.startsWith("/legal/")
        ? pathWithoutHash.slice("/legal/".length).replace(/^\/+|\/+$/g, "")
        : fallbackName.replace(/[_\s]+/g, "-").toLowerCase();
  if (!slug) return null;

  const highlighted = hit._highlightResult?.data?.value;
  const rawSnippet =
    typeof highlighted === "string" && highlighted.trim()
      ? highlighted.replace(/<[^>]+>/g, "")
      : typeof hit.data === "string"
        ? hit.data
        : "";

  const isKnownDocRoute =
    rawPath.startsWith("/docs/") ||
    rawPath.startsWith("/articles/") ||
    rawPath.startsWith("/legal/");

  return {
    name: filename || slug,
    slug,
    label: hit.title?.trim() || docLabel(fallbackName || slug),
    path: isKnownDocRoute
      ? rawPath
      : rawPath.startsWith("/")
        ? rawPath
        : `/docs/${slug}`,
    snippet: rawSnippet.replace(/\s+/g, " ").trim().slice(0, 140),
  };
};

export const BASE_NAV_ITEMS: NavResult[] = [
  // Top Pages
  {
    type: "nav",
    label: "Dashboard",
    path: "/dashboard",
    icon: <LayoutDashboard size={16} />,
    group: "Pages",
    platform: "both",
    keywords: ["home", "overview", "stats", "analytics"],
  },
  {
    type: "nav",
    label: "Agents",
    path: "/agents",
    icon: <Bot size={16} />,
    group: "Pages",
    platform: "both",
    keywords: ["ai", "subagents", "bots", "assistant", "prompt"],
  },
  {
    type: "nav",
    label: "Usecases",
    path: "/usecases",
    icon: <Activity size={16} />,
    group: "Pages",
    platform: "both",
    keywords: ["templates", "solutions", "blueprints", "catalog"],
  },
  {
    type: "nav",
    label: "Documentation",
    path: "/docs",
    icon: <BookOpen size={16} />,
    group: "Pages",
    platform: "both",
    keywords: ["guide", "help", "api", "manual", "docs"],
  },
  {
    type: "nav",
    label: "UI Preferences",
    path: "/admin/preferences",
    icon: <SlidersHorizontal size={16} />,
    group: "Pages",
    platform: "both",
    hiddenUnlessSearched: true,
    keywords: ["settings", "config", "theme", "dark", "light"],
  },

  // Security Specific
  {
    type: "nav",
    label: "Incidents",
    path: "/incidents",
    icon: <AlertTriangle size={16} />,
    group: "Security",
    platform: "security",
    keywords: ["cases", "alerts", "tickets", "issues", "investigation", "soar"],
  },
  {
    type: "nav",
    label: "Vulnerabilities",
    path: "/vulnerabilities",
    icon: <Bug size={16} />,
    group: "Security",
    platform: "security",
    keywords: ["cve", "cves", "patches", "advisories", "findings"],
  },
  {
    type: "nav",
    label: "Host Monitors",
    path: "/monitors",
    icon: <MonitorCheck size={16} />,
    group: "Security",
    platform: "security",
    keywords: ["sensors", "hosts", "endpoints", "agents", "devices"],
  },

  // Automation Specific
  {
    type: "nav",
    label: "Workflows",
    path: "/workflows",
    icon: <Workflow size={16} />,
    group: "Automation",
    platform: "automation",
    keywords: [
      "playbook",
      "playbooks",
      "runbook",
      "runbooks",
      "flows",
      "automations",
      "pipeline",
    ],
  },
  {
    type: "nav",
    label: "Apps",
    path: "/apps",
    icon: <Braces size={16} />,
    group: "Automation",
    platform: "automation",
    keywords: ["integrations", "connectors", "plugins", "tools", "modules"],
  },
  {
    type: "nav",
    label: "Storage & Datastore",
    path: "/admin?tab=datastore",
    icon: <HardDrive size={16} />,
    group: "Automation",
    platform: "automation",
    keywords: ["database", "variables", "vars", "data", "store"],
  },
  {
    type: "nav",
    label: "Files & Assets",
    path: "/admin?tab=files",
    icon: <FileText size={16} />,
    group: "Automation",
    platform: "automation",
    keywords: ["upload", "attachments", "assets"],
  },
];

/** Preview only; discovery keeps every retrieved match. No matching rules live here. */
export function previewSearchResults(results: SearchResult[]): SearchResult[] {
  const counts = new Map<SearchResult["type"], number>();
  return results.filter((result) => {
    const count = (counts.get(result.type) ?? 0) + 1;
    counts.set(result.type, count);
    if (result.type === "nav" || result.type === "see_all") return true;
    const limit =
      result.type === "app" || result.type === "correlation" ? 6 : 5;
    return count <= limit;
  });
}

export type DocGroupId =
  | 'usability'
  | 'automation'
  | 'security'
  | 'infrastructure'
  | 'other';

export interface DocGroupDefinition {
  id: DocGroupId;
  label: string;
  description: string;
  /** Hyphenated slugs in display order. Underscore names are normalised first. */
  slugs: string[];
}

export const DOC_GROUPS: DocGroupDefinition[] = [
  {
    id: 'usability',
    label: 'Usability',
    description: 'Platform overview, getting started, tenants, features, and API reference.',
    slugs: ['getting-started', 'about', 'tenants', 'features', 'api'],
  },
  {
    id: 'automation',
    label: 'Automation',
    description: 'Workflows, apps, AI agents, and playbook automations.',
    slugs: ['workflows', 'triggers', 'apps', 'liquid', 'ai'],
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Incident triage, vulnerability management, host posture, and response.',
    slugs: ['incidents', 'vulnerabilities', 'monitors', 'host-monitors', 'detection', 'sigma'],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure',
    description: 'Architecture, configuration, extensions, and troubleshooting.',
    slugs: ['architecture', 'configuration', 'extensions', 'troubleshooting'],
  },
];

export const OTHER_GROUP = {
  id: 'other' as const,
  label: 'More',
  description: 'Everything else.',
};

export const DOC_LABEL_OVERRIDES: Record<string, string> = {
  ai: 'Agents & AI',
  api: 'API Reference',
  'getting-started': 'Getting Started',
  incidents: 'Incidents & Cases',
  vulnerabilities: 'Vulnerabilities',
  monitors: 'Host Monitors',
  'host-monitors': 'Host Monitors',
  about: 'About Shuffle',
  tenants: 'Tenants & Multi-Tenancy',
  features: 'Features Overview',
  workflows: 'Workflows',
  triggers: 'Triggers',
  liquid: 'Liquid Templating',
  apps: 'Apps & Integrations',
  extensions: 'Extensions',
  architecture: 'Architecture',
  configuration: 'Configuration',
  troubleshooting: 'Troubleshooting',
};

export type StartHereIcon = 'rocket' | 'workflow' | 'api' | 'server';

export interface StartHereCard {
  doc: string;
  icon: StartHereIcon;
  label: string;
  description: string;
}

export const START_HERE: StartHereCard[] = [
  {
    doc: 'getting-started',
    icon: 'rocket',
    label: 'Getting Started',
    description: 'Set up Shuffle and connect your first tools.',
  },
  {
    doc: 'workflows',
    icon: 'workflow',
    label: 'Workflows',
    description: 'Build, run and schedule automations.',
  },
  {
    doc: 'api',
    icon: 'api',
    label: 'API Reference',
    description: 'Endpoints, authentication, and request examples.',
  },
  {
    doc: 'configuration#installation',
    icon: 'server',
    label: 'Self-host with Docker',
    description: 'Install and run Shuffle on your own infrastructure.',
  },
];

export const normalizeSlug = (value: string | undefined | null): string =>
  String(value ?? '')
    .replace(/_+/g, '-')
    .toLowerCase();


export const getDocGroup = (slug: string): DocGroupDefinition => {
  const usability = DOC_GROUPS.find((g) => g.id === 'usability') || DOC_GROUPS[0];
  if (!slug || slug === 'index') return usability;
  const clean = normalizeSlug(slug);
  return DOC_GROUPS.find((g) => g.slugs.includes(clean)) || usability;
};


export const getDocDisplayLabel = (slug: string, fallbackName?: string): string => {
  const override = DOC_LABEL_OVERRIDES[normalizeSlug(slug)];
  if (override) return override;
  const raw = fallbackName || slug || '';
  return raw.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

export interface DocListEntry {
  name?: string;
  slug?: string;
  label?: string;
}

export interface GroupedDoc {

  target: string;
  label: string;
}

export interface GroupedDocs {
  id: DocGroupId;
  label: string;
  description: string;
  docs: GroupedDoc[];
}
export const FALLBACK_DOC_NAMES: string[] = DOC_GROUPS.flatMap((g) => g.slugs).filter(
  (s) => s !== 'host-monitors' && s !== 'sigma',
);

export const groupDocs = (docs: DocListEntry[]): GroupedDocs[] => {
  const bySlug = new Map<string, GroupedDoc>();
  (docs || []).forEach((doc) => {
    const target = doc?.slug || doc?.name;
    if (!target) return;
    const key = normalizeSlug(target);
    if (bySlug.has(key)) return;
    bySlug.set(key, { target, label: doc.label || getDocDisplayLabel(key, doc.name || target) });
  });

  const used = new Set<string>();
  const groups: GroupedDocs[] = DOC_GROUPS.map((g) => {
    const items: GroupedDoc[] = [];
    g.slugs.forEach((slug) => {
      const hit = bySlug.get(slug);
      if (hit && !used.has(slug)) {
        used.add(slug);
        items.push({ ...hit, label: getDocDisplayLabel(slug, hit.label) });
      }
    });
    return { id: g.id, label: g.label, description: g.description, docs: items };
  });

  const rest: GroupedDoc[] = [];
  bySlug.forEach((hit, slug) => {
    if (!used.has(slug)) rest.push(hit);
  });
  if (rest.length > 0) groups.push({ ...OTHER_GROUP, docs: rest });

  return groups.filter((g) => g.docs.length > 0);
};

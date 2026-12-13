/**
 * What search engines and link previews receive for a usecase page.
 *
 * The public set is exactly what a signed-out visitor sees on /usecases
 * (`filterVisibleUsecases` with `isAuthenticated: false`), so a usecase hidden
 * from the catalog is never advertised to crawlers.
 */
import {
  DEFAULT_USECASES,
  FLOW_PHASES,
  TOOL_CATEGORIES,
  filterVisibleUsecases,
  slugify,
  type Usecase,
} from '@/Shuffle-Core/config/usecases';
import { USECASE_SHARE_IMAGES } from '@/lib/usecaseShareImages';

const BASE_URL = 'https://shuffle.security';

/** How a usecase is switched on, as told to search engines and agents. */
export const USECASE_SETUP_TEXT =
  'Enable this usecase with one click from the Usecases page once your tools are connected. Shuffle Security sets up the automation for you, so there is no workflow to build by hand.';

/** How visitors reach the team. Same contact points the product itself links to. */
export const SUPPORT_EMAIL = 'support@shuffler.io';
export const SUPPORT_URL = 'https://shuffler.io/contact?category=support';
export const SUPPORT_TEXT =
  'Shuffle Security is supported by a human team. If you get stuck during setup, you can reach us directly by email or through the contact page.';

export interface UsecaseToolGroup {
  role: 'source' | 'destination';
  label: string;
  description: string;
  examples: string[];
}

export interface PublicUsecase {
  id: string;
  /** URL segment the Usecases page itself navigates to: /usecases/{slug}. */
  slug: string;
  label: string;
  description: string;
  agenticDescription: string;
  tags: string[];
  step: number;
  phaseLabel: string;
  /** What this stage of the flow is for. */
  phaseSummary: string;
  /** The kinds of tools involved, with what they do and examples of each. */
  tools: UsecaseToolGroup[];
  /** Where the data comes from; null when Shuffle itself starts the flow. */
  source: string | null;
  targets: string[];
  /** Absolute 1200x630 share image, when one has been generated. */
  image?: string;
}

/** Names shown on the page that differ from the stored catalog label. */
const DISPLAY_LABELS: Record<string, string> = {
  case_management_cases_forward_1: 'Forward Incidents',
};

/** Flows Shuffle starts itself, with the places they deliver to. */
const SHUFFLE_SOURCED_TARGETS: Record<string, string[]> = {
  case_management_incident_routing_1: ['Cases'],
  case_management_communication_1: ['Communication', 'Cases'],
  case_management_cases_forward_1: ['Communication', 'Cases'],
  case_management_assign_escalate_1: ['Cases'],
  case_management_schedules_notifications_1: ['Communication'],
  case_management_asset_management_monitors_1: ['Assets'],
  case_management_agent_ai_incident_handling_1: ['Cases'],
};

const categoryName = (id: string): string => TOOL_CATEGORIES.find((c) => c.id === id)?.label ?? id;

const toolGroup = (role: UsecaseToolGroup['role'], label: string): UsecaseToolGroup[] => {
  const category = TOOL_CATEGORIES.find((c) => c.label === label);
  return category
    ? [{ role, label, description: category.description, examples: category.examples }]
    : [];
};

const toPublic = (u: Usecase): PublicUsecase => {
  const phase = FLOW_PHASES.find((p) => p.id === u.phase);
  const shuffleTargets = SHUFFLE_SOURCED_TARGETS[u.id];
  const image = USECASE_SHARE_IMAGES[u.id];
  const source = shuffleTargets ? null : categoryName(u.source);
  const targets = shuffleTargets ?? [categoryName(u.target)];
  return {
    id: u.id,
    slug: slugify(u.label),
    label: DISPLAY_LABELS[u.id] ?? u.label,
    description: u.description,
    agenticDescription: u.agenticDescription,
    tags: u.tags,
    step: phase?.step ?? 1,
    phaseLabel: phase?.label ?? '',
    phaseSummary: phase?.subtitle ?? '',
    tools: [
      ...(source ? toolGroup('source', source) : []),
      ...targets.flatMap((label) => toolGroup('destination', label)),
    ],
    source,
    targets,
    ...(image ? { image: `${BASE_URL}${image}` } : {}),
  };
};

export const PUBLIC_USECASES: PublicUsecase[] = filterVisibleUsecases(DEFAULT_USECASES, {
  isAuthenticated: false,
}).map(toPublic);

/** Resolve a /usecases/{segment} value (name slug or id) to a public usecase. */
export const findPublicUsecase = (segment: string | undefined): PublicUsecase | null => {
  if (!segment) return null;
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    /* keep the raw segment */
  }
  const wanted = slugify(decoded);
  return (
    PUBLIC_USECASES.find((u) => u.slug === wanted) ??
    PUBLIC_USECASES.find((u) => slugify(u.id) === wanted) ??
    null
  );
};

export const usecasePath = (u: Pick<PublicUsecase, 'slug'>): string => `/usecases/${u.slug}`;

export const usecaseFlowText = (u: PublicUsecase): string =>
  `${u.source ?? 'Shuffle'} to ${u.targets.join(' and ')}`;

export const usecaseSeoTitle = (u: PublicUsecase): string => `${u.label}: One-Click Security Automation`;

export const usecaseSeoDescription = (u: PublicUsecase, max = 155): string => {
  const clean = u.description.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd()}...`;
};

/** Structured data for one usecase page, shared by the route head and tests. */
export const usecaseStructuredData = (u: PublicUsecase) => ({
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: usecaseSeoTitle(u),
  name: u.label,
  description: u.description,
  abstract: u.agenticDescription,
  url: `${BASE_URL}${usecasePath(u)}`,
  mainEntityOfPage: `${BASE_URL}${usecasePath(u)}`,
  articleSection: u.phaseLabel,
  about: usecaseFlowText(u),
  keywords: [...u.tags, ...u.tools.map((t) => t.label)].join(', '),
  mentions: u.tools.flatMap((t) => t.examples.map((name) => ({ '@type': 'SoftwareApplication', name }))),
  isPartOf: { '@type': 'CollectionPage', name: 'Security automation usecases', url: `${BASE_URL}/usecases` },
  ...(u.image ? { image: u.image } : {}),
  publisher: {
    '@type': 'Organization',
    name: 'Shuffle Security',
    url: BASE_URL,
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: SUPPORT_EMAIL, url: SUPPORT_URL },
  },
});

/** The usecase list as plain Markdown lines for /llms.txt. */
export const usecaseLlmsLines = (): string[] =>
  PUBLIC_USECASES.map((u) => `- [${u.label}](${usecasePath(u)}): ${usecaseFlowText(u)}. ${u.description}`);

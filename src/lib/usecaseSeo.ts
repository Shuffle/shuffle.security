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

const toPublic = (u: Usecase): PublicUsecase => {
  const phase = FLOW_PHASES.find((p) => p.id === u.phase);
  const shuffleTargets = SHUFFLE_SOURCED_TARGETS[u.id];
  const image = USECASE_SHARE_IMAGES[u.id];
  return {
    id: u.id,
    slug: slugify(u.label),
    label: DISPLAY_LABELS[u.id] ?? u.label,
    description: u.description,
    agenticDescription: u.agenticDescription,
    tags: u.tags,
    step: phase?.step ?? 1,
    phaseLabel: phase?.label ?? '',
    source: shuffleTargets ? null : categoryName(u.source),
    targets: shuffleTargets ?? [categoryName(u.target)],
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

export const usecaseSeoTitle = (u: PublicUsecase): string => `${u.label}: Security Automation Usecase`;

export const usecaseSeoDescription = (u: PublicUsecase, max = 155): string => {
  const clean = u.description.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd()}...`;
};

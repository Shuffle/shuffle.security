import React, { useEffect, useState } from 'react';
import { Box, Skeleton, Typography, useMediaQuery, useTheme } from '@mui/material';
import {
  ArrowRight,
  BookOpen,
  Network,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  Workflow,
  Braces,
} from 'lucide-react';
import {
  FALLBACK_DOC_NAMES,
  START_HERE,
  groupDocs,
  normalizeSlug,
  type DocListEntry,
  type StartHereCard,
  type StartHereIcon,
} from './docGroups';

const ORANGE = '#FF8544';
const PINK = '#fd4c62';
const PANEL_BORDER = '1px solid rgba(255, 255, 255, 0.1)';

export interface DocsLandingHeroApp {
  src: string;
  padded?: boolean;
}

export interface DocsLandingProps {
  docs?: DocListEntry[] | null;
  linkComponent?: React.ElementType;
  docsPath?: string;
  onSearchClick?: () => void;
  searchSlot?: React.ReactNode;
  searchResults?: React.ReactNode;
  heroApps?: DocsLandingHeroApp[];
  hubLogoSrc?: string;
  afterHero?: React.ReactNode;
  /** If true, the built-in illustration is not rendered (hosts that supply their own in `afterHero`). Defaults to false. */
  hideIllustration?: boolean;
  startHere?: StartHereCard[];
  isMobile?: boolean;
  footerLinks?: Array<{ label: string; href: string }>;
}

const DEFAULT_FOOTER_LINKS = [
  { label: 'Talk to support', href: 'https://shuffler.io/contact?category=support' },
  { label: 'Ask the community', href: 'https://discord.gg/B2CBzUm' },
  { label: 'Documentation on GitHub', href: 'https://github.com/Shuffle/shuffle-docs/tree/master/docs' },
];

const DefaultLink = React.forwardRef<HTMLAnchorElement, { to: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>>(
  ({ to, ...rest }, ref) => <a ref={ref} href={to} {...rest} />,
);
DefaultLink.displayName = 'DocsLandingDefaultLink';

type LucideIcon = React.ComponentType<{ size?: number | string; color?: string; style?: React.CSSProperties }>;

const START_ICONS: Record<StartHereIcon, LucideIcon> = {
  rocket: Rocket,
  workflow: Workflow,
  api: Braces,
  server: Server,
};

const GROUP_ICONS: Record<string, LucideIcon> = {
  usability: Rocket,
  automation: Network,
  security: ShieldCheck,
  infrastructure: Server,
};

const APP_SLOTS: Array<[number, number]> = [
  [64, 40],
  [136, 100],
  [64, 160],
  [136, 220],
  [64, 280],
];
const HUB_OUTPUTS: Array<[number, string]> = [
  [50, 'Email Management'],
  [160, 'Trigger Scans'],
  [270, 'Threat Intel Received'],
];
const HUB = { x: 430, y: 160 };

const SHUFFLE_GLYPH = [
  'M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22',
  'm18 2 4 4-4 4',
  'M2 6h1.9c1.5 0 2.9.9 3.6 2.2',
  'M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8',
  'm18 14 4 4-4 4',
];

const HeroIllustration = ({
  isMobile,
  apps,
  hubLogoSrc,
}: {
  isMobile: boolean;
  apps?: DocsLandingHeroApp[];
  hubLogoSrc?: string;
}) => (
  <Box
    role="img"
    aria-label="Illustration: your security tools feed into Shuffle, which triggers email management, scans and threat intel actions"
    sx={{
      width: '100%',
      borderRadius: '14px',
      border: PANEL_BORDER,
      boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)',
      backgroundColor: '#1b1b1c',
      overflow: 'hidden',
      '& .docs-flow': { animation: 'docsFlowHub 1.8s linear infinite' },
      '& .docs-pulse': { animation: 'docsPulse 3s ease-in-out infinite', transformOrigin: '430px 160px' },
      '@keyframes docsFlowHub': { to: { strokeDashoffset: -20 } },
      '@keyframes docsPulse': {
        '0%, 100%': { opacity: 0.55, transform: 'scale(1)' },
        '50%': { opacity: 0.9, transform: 'scale(1.08)' },
      },
      '@media (prefers-reduced-motion: reduce)': {
        '& .docs-flow, & .docs-pulse': { animation: 'none' },
      },
    }}
  >
    <svg
      viewBox="0 0 900 320"
      width="100%"
      style={{ display: 'block', maxHeight: isMobile ? 220 : 320 }}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="docsHubGlow">
          <stop offset="0" stopColor={ORANGE} stopOpacity="0.55" />
          <stop offset="1" stopColor={ORANGE} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="docsHubFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB07A" />
          <stop offset="1" stopColor={ORANGE} />
        </linearGradient>
        {/* userSpaceOnUse: a horizontal line has a zero-height bounding box, which breaks objectBoundingBox gradients. */}
        <linearGradient id="docsHubOut" gradientUnits="userSpaceOnUse" x1="470" y1="0" x2="650" y2="0">
          <stop offset="0" stopColor={ORANGE} />
          <stop offset="1" stopColor={PINK} />
        </linearGradient>
      </defs>

      {/* inputs -> hub */}
      {APP_SLOTS.map(([x, y]) => {
        const d = `M${x + 24} ${y} C300 ${y} 300 ${HUB.y} ${HUB.x - 40} ${HUB.y}`;
        return (
          <g key={`in-${y}`}>
            <path d={d} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
            <path
              className="docs-flow"
              d={d}
              fill="none"
              stroke="rgba(255,133,68,0.55)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="3 17"
            />
          </g>
        );
      })}

      {/* hub -> outputs */}
      {HUB_OUTPUTS.map(([y]) => {
        const d = `M${HUB.x + 40} ${HUB.y} C560 ${HUB.y} 560 ${y} 650 ${y}`;
        return (
          <g key={`out-${y}`}>
            <path d={d} fill="none" stroke="url(#docsHubOut)" strokeWidth="2.5" />
            <circle cx="650" cy={y} r="4" fill={PINK} />
          </g>
        );
      })}

      {/* app nodes: host logos if supplied, otherwise neutral discs */}
      {APP_SLOTS.map(([x, y], i) => {
        const app = apps?.[i];
        if (!app) {
          return (
            <g key={`app-${y}`}>
              <circle cx={x} cy={y} r="24" fill="#252526" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
              <rect x={x - 9} y={y - 9} width="18" height="18" rx="5" fill="none" stroke={ORANGE} strokeWidth="1.6" />
            </g>
          );
        }
        return app.padded ? (
          <g key={app.src}>
            <circle cx={x} cy={y} r="24" fill="#fff" />
            <image href={app.src} x={x - 14} y={y - 14} width="28" height="28" />
          </g>
        ) : (
          <image key={app.src} href={app.src} x={x - 24} y={y - 24} width="48" height="48" />
        );
      })}

      {/* hub */}
      <circle className="docs-pulse" cx={HUB.x} cy={HUB.y} r="78" fill="url(#docsHubGlow)" />
      <circle cx={HUB.x} cy={HUB.y} r="44" fill="none" stroke="rgba(255,133,68,0.35)" strokeWidth="1.5" />
      <circle cx={HUB.x} cy={HUB.y} r="36" fill="url(#docsHubFill)" />
      {hubLogoSrc ? (
        <image
          href={hubLogoSrc}
          x={HUB.x - 16}
          y={HUB.y - 16}
          width="32"
          height="32"
          style={{ filter: 'brightness(0) invert(1)' }}
        />
      ) : (
        <g
          transform={`translate(${HUB.x - 16} ${HUB.y - 16}) scale(${32 / 24})`}
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {SHUFFLE_GLYPH.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      )}

      {/* output labels */}
      {HUB_OUTPUTS.map(([y, label]) => (
        <text
          key={label}
          x="664"
          y={y + 5}
          fill="#fff"
          fontSize="16"
          fontWeight="600"
          fontFamily="Inter, Helvetica, Arial, sans-serif"
        >
          {label}
        </text>
      ))}
    </svg>
  </Box>
);

const DocsLanding: React.FC<DocsLandingProps> = ({
  docs,
  linkComponent,
  docsPath = '/docs',
  onSearchClick,
  searchSlot,
  searchResults,
  heroApps,
  hubLogoSrc,
  afterHero,
  hideIllustration = false,
  startHere = START_HERE,
  isMobile: isMobileProp,
  footerLinks = DEFAULT_FOOTER_LINKS,
}) => {
  const theme = useTheme();
  const narrow = useMediaQuery(theme.breakpoints.down('sm'));
  const isMobile = isMobileProp ?? narrow;
  const LinkComp = (linkComponent || DefaultLink) as React.ElementType;
  const base = docsPath.replace(/\/+$/, '');

  // Colours follow the resolved MUI mode. The banner is a dark panel in both modes.
  const dark = theme.palette.mode === 'dark';
  const c = {
    text: theme.palette.text.primary,
    muted: theme.palette.text.secondary,
    accent: dark ? ORANGE : '#cc5f1f',
    border: dark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.12)',
    borderHover: dark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.3)',
    card: dark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.025)',
    cardHover: dark ? 'rgba(255, 133, 68, 0.07)' : 'rgba(204, 95, 31, 0.06)',
    input: dark ? 'rgba(255, 255, 255, 0.04)' : '#ffffff',
    skeleton: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)',
  };

  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(t);
  }, []);
  const list = Array.isArray(docs) ? docs.filter((d) => d && (d.slug || d.name)) : [];
  const loading = list.length === 0 && !waited;
  const groups = groupDocs(list.length > 0 ? list : FALLBACK_DOC_NAMES.map((name) => ({ name })));

  // A card says "workflows" or "getting-started"; the host's list may call it
  // "getting_started". Point at the host's own name so the link resolves.
  const resolveTarget = (doc: string) => {
    const [slug, hash] = doc.split('#');
    const hit = list.find((d) => normalizeSlug(d.slug || d.name) === normalizeSlug(slug));
    const target = hit ? (hit.slug || hit.name) : slug;
    return `${base}/${target}${hash ? `#${hash}` : ''}`;
  };

  const searchBar = searchSlot ? (
    <Box sx={{ maxWidth: 720, mb: 4 }}>{searchSlot}</Box>
  ) : onSearchClick ? (
    <Box
      role="button"
      tabIndex={0}
      aria-label="Search documentation"
      onClick={onSearchClick}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') onSearchClick();
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        maxWidth: 720,
        height: 48,
        px: 2,
        mb: 4,
        cursor: 'text',
        color: c.muted,
        fontSize: 16,
        borderRadius: '10px',
        border: c.border,
        backgroundColor: c.input,
        '&:hover': { borderColor: c.borderHover },
      }}
    >
      <Search size={20} />
      Find documentation
    </Box>
  ) : null;

  return (
    <Box sx={{ position: 'relative', textAlign: 'left', pb: 10, maxWidth: 1100, mx: 'auto' }}>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: isMobile ? 120 : 150,
          left: '12%',
          width: '76%',
          height: 260,
          filter: 'blur(100px)',
          opacity: 0.22,
          pointerEvents: 'none',
          background: `radial-gradient(ellipse at 35% 50%, ${ORANGE}, transparent 60%), radial-gradient(ellipse at 70% 50%, ${PINK}, transparent 60%)`,
        }}
      />

      <Box sx={{ position: 'relative', mb: searchResults ? 3 : 6 }}>
        <Typography
          sx={{ color: c.accent, fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', mb: 1.5 }}
        >
          Documentation
        </Typography>
        <Typography component="h1" sx={{ color: c.text, fontSize: isMobile ? 28 : 36, fontWeight: 700, lineHeight: 1.2, mb: 1.5 }}>
          Shuffle Documentation
        </Typography>
        <Typography sx={{ color: c.muted, fontSize: 16, lineHeight: 1.7, mb: 3 }}>
          Setup, integrations, workflows, and automation.
        </Typography>
        {searchBar}
        {!searchResults && !hideIllustration && <HeroIllustration isMobile={isMobile} apps={heroApps} hubLogoSrc={hubLogoSrc} />}
        {!searchResults && afterHero && <Box sx={{ mt: 3 }}>{afterHero}</Box>}
      </Box>

      {searchResults ? (
        <Box sx={{ position: 'relative' }}>{searchResults}</Box>
      ) : (
        <>
          {/* Columns follow the space this section really has (sidebars and side
              panels shrink it), not the window width. */}
          <Box component="section" aria-labelledby="docs-start-title" sx={{ position: 'relative', mb: 5, containerType: 'inline-size' }}>
            <Typography id="docs-start-title" component="h2" sx={{ color: c.text, fontSize: 18, fontWeight: 600, mb: 2 }}>
              Start here
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                '@container (min-width: 520px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
                '@container (min-width: 900px)': { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
              {startHere.map((card) => {
                const Icon = START_ICONS[card.icon] || BookOpen;
                return (
                  <Box
                    key={card.doc}
                    component={LinkComp}
                    to={resolveTarget(card.doc)}
                    sx={{
                      display: 'block',
                      minWidth: 0,
                      overflowWrap: 'anywhere',
                      p: 2.5,
                      borderRadius: '12px',
                      border: c.border,
                      backgroundColor: c.card,
                      textDecoration: 'none',
                      transition: 'border-color 0.15s, background-color 0.15s',
                      '&:hover': { borderColor: c.accent, backgroundColor: c.cardHover },
                      '&:hover .docs-card-arrow': { transform: 'translateX(4px)' },
                      '&:focus-visible': { outline: `2px solid ${c.accent}`, outlineOffset: 2 },
                    }}
                  >
                    <Box sx={{ mb: 1.5, lineHeight: 0 }}>
                      <Icon size={28} color={c.accent} />
                    </Box>
                    <Typography
                      sx={{ color: c.accent, fontWeight: 600, fontSize: 16, mb: 0.75, display: 'flex', alignItems: 'center', gap: 0.75 }}
                    >
                      {card.label}
                      <ArrowRight
                        className="docs-card-arrow"
                        size={16}
                        style={{ transition: 'transform 0.15s' }}
                      />
                    </Typography>
                    <Typography sx={{ color: c.muted, fontSize: 14, lineHeight: 1.6 }}>{card.description}</Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>

          <Box component="section" aria-label="Documentation topics" sx={{ position: 'relative', borderTop: c.border, pt: 4, containerType: 'inline-size' }}>
            <Typography sx={{ color: c.muted, fontSize: 14, mb: 3 }}>Browse all topics</Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                '@container (min-width: 640px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
                columnGap: 5,
                rowGap: 4,
              }}
            >
              {loading
                ? [0, 1, 2, 3].map((n) => (
                    <Box key={n} aria-hidden>
                      <Skeleton variant="rounded" width={170} height={26} sx={{ bgcolor: c.skeleton, mb: 1.5 }} />
                      <Skeleton variant="rounded" width="85%" height={14} sx={{ bgcolor: c.skeleton, mb: 2 }} />
                      {[0, 1, 2, 3].map((m) => (
                        <Skeleton key={m} variant="rounded" width={`${60 - m * 6}%`} height={16} sx={{ bgcolor: c.skeleton, mb: 1.25 }} />
                      ))}
                    </Box>
                  ))
                : groups.map((group) => {
                    const Icon = GROUP_ICONS[group.id] || BookOpen;
                    return (
                      <Box key={group.id} component="section" aria-labelledby={`docs-group-${group.id}`} sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 0.75 }}>
                          <Icon size={24} color={c.accent} />
                          <Typography id={`docs-group-${group.id}`} component="h2" sx={{ color: c.text, fontSize: 20, fontWeight: 600 }}>
                            {group.label}
                          </Typography>
                        </Box>
                        <Typography sx={{ color: c.muted, fontSize: 14, lineHeight: 1.7, mb: 1.5 }}>{group.description}</Typography>
                        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                          {group.docs.map((doc) => (
                            <Box component="li" key={doc.target}>
                              <Typography
                                component={LinkComp}
                                to={`${base}/${doc.target}`}
                                sx={{
                                  display: 'block',
                                  py: 0.75,
                                  color: c.text,
                                  fontSize: 15,
                                  textDecoration: 'none',
                                  overflowWrap: 'anywhere',
                                  '&:hover': { color: c.accent, textDecoration: 'underline' },
                                }}
                              >
                                {doc.label}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    );
                  })}
            </Box>
          </Box>
        </>
      )}

      <Box sx={{ position: 'relative', mt: 5, pt: 3, borderTop: c.border, display: 'flex', gap: 3, flexWrap: 'wrap', fontSize: 14 }}>
        {footerLinks.map((link) => (
          <Typography
            key={link.href}
            component="a"
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: c.muted, textDecoration: 'none', '&:hover': { color: c.accent } }}
          >
            {link.label}
          </Typography>
        ))}
      </Box>
    </Box>
  );
};

export default DocsLanding;
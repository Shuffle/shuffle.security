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
  Shield,
  Bot,
  Activity,
  ArrowRight,
  Compass,
  ExternalLink,
} from 'lucide-react';
import {
  getShuffleCoreWorkflowUrl,
} from '../api';
import {
  navigateToShuffleCore,
  navigateToShuffleSecurity,
} from '../lib/authHandoff';
import {
  slugify,
  categoryLabel,
} from '../config/usecases';

import { SEARCH_OPEN_EVENT } from './searchEvents';

export { SEARCH_OPEN_EVENT };

export * from '../lib/searchModel';
import { useUnifiedSearch } from '../hooks/useUnifiedSearch';
import { previewSearchResults, type SearchResult } from '../lib/searchModel';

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

  const inputRef = useRef<HTMLInputElement>(null);
  const { results: allResults, algoliaLoading, correlationsLoading } = useUnifiedSearch(query, { enableCorrelations, enabled: open });
  const results = useMemo(() => previewSearchResults(allResults), [allResults]);

  // Reset state on open
  useEffect(() => {
    if (open) {
      setQuery('');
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

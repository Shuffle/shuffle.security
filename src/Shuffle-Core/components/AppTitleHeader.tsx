/**
 * AppTitleHeader — Standalone title/header card for an app.
 *
 * Shows avatar (with valid-auth border), name, Verified/Pending chip,
 * categories, and either an "Activate/Deactivate" or "+ Add" action.
 *
 * Pure presentational component — pass in already-resolved props.
 */

import { useState } from 'react';
import { Box, Typography, Avatar, Chip, Button, Tooltip } from '@mui/material';
import {
  CheckCircle2 as CheckCircleIcon,
  AlertCircle as ErrorOutlineIcon
} from 'lucide-react';
import { motion } from 'framer-motion';
import { isNoAuthApp, getBuiltInAppImage } from '@/Shuffle-Core/noAuthApps';
import { publicAppImage } from '@/Shuffle-Core/publicAppImages';
import { McpSetupButtons } from '@/Shuffle-Core/components/oauth/McpSetupButtons';
import type { ShuffleHostProps } from '@/Shuffle-Core/host-props';

export interface AppTitleHeaderProps extends ShuffleHostProps {
  /** Display name of the app (will be capitalized via CSS). */
  name: string;
  /** Canonical app name/slug used for MCP setup URLs (defaults to `name`). */
  mcpAppName?: string;
  /** Hide the ChatGPT / Claude MCP setup buttons in the header. */
  hideMcpButtons?: boolean;
  /** Whether the title header should stick to the top when scrolling. Defaults to true. */
  sticky?: boolean;
  /** Top offset when sticky. Defaults to 0. */
  stickyTop?: number | string | Record<string, unknown>;
  /** Image URL for the app icon. */
  image?: string;
  /** Whether at least one valid authentication exists. */
  hasValidAuth?: boolean;
  /** Whether at least one auth entry exists (valid or not). */
  hasAnyAuth?: boolean;
  /** Whether the host is authenticated — controls Verified/Pending chip + Activate button visibility. */
  isAuthenticated?: boolean;
  /** App categories to display as chips. */
  categories?: string[];
  /** Activation state — `null` hides the Activate button. */
  isActivated?: boolean | null;
  /** Whether activation toggle is in-flight. */
  activateLoading?: boolean;
  /** Called when user clicks Activate/Deactivate. */
  onActivateToggle?: () => void;
  /** Ingestion state — `null` or undefined hides the Ingest button. */
  isIngestEnabled?: boolean | null;
  /** Whether ingestion toggle is in-flight. */
  ingestLoading?: boolean;
  /** Called when user clicks Enable ingest / Ingest enabled. */
  onIngestToggle?: () => void;
  /** When true, visually highlight the Activate button to signal an
   *  automatic click is happening (e.g. from a usecase auto-activate flow). */
  highlightActivate?: boolean;
  /** When provided, replaces the Activate button with "+ Add". */
  onAdd?: () => void;
  /** Called when the auth status chip is clicked (host may expand its auth section). */
  onAuthClick?: () => void;
  /** Hide the Verified / Pending / Ingesting status chips next to the name. */
  hideStatusChips?: boolean;
}

export default function AppTitleHeader({
  name,
  mcpAppName,
  hideMcpButtons = false,
  sticky = true,
  stickyTop = 0,
  image,
  hasValidAuth = false,
  hasAnyAuth = false,
  isAuthenticated = true,
  categories,
  isActivated = null,
  activateLoading = false,
  onActivateToggle,
  isIngestEnabled = null,
  ingestLoading = false,
  onIngestToggle,
  highlightActivate = false,
  onAdd,
  hideStatusChips = false,
  globalUrl,
  theme,
  colorMode,
}: AppTitleHeaderProps) {
  const isBuiltIn = isNoAuthApp(name);
  const resolvedImage = image || (isBuiltIn ? (getBuiltInAppImage(name) || undefined) : undefined) || publicAppImage(name) || undefined;
  const showMcpButtons = !isBuiltIn && !hideMcpButtons;

  return (
    <Box
      sx={{
        position: sticky ? 'sticky' : 'relative',
        top: sticky ? (stickyTop as any) : undefined,
        zIndex: sticky ? 20 : undefined,
        mb: 4,
      }}
    >
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            p: 2.5,
            borderRadius: 3,
            backgroundColor: 'hsl(var(--card))',
            backgroundImage: 'linear-gradient(135deg, hsl(var(--foreground) / 0.03) 0%, hsl(var(--foreground) / 0.01) 100%)',
            backdropFilter: 'blur(12px)',
            border: '1px solid hsl(var(--border))',
            boxShadow: sticky ? '0 8px 24px -12px rgba(0, 0, 0, 0.35)' : undefined,
            flexWrap: 'wrap',
          }}
        >
        <Avatar
          src={resolvedImage}
          alt={name}
          sx={{
            width: 56,
            height: 56,
            borderRadius: '14px',
            backgroundColor: 'hsl(var(--muted))',
            border: '2px solid',
            borderColor: hasValidAuth || isBuiltIn
              ? 'hsl(var(--severity-low))'
              : hasAnyAuth
                ? 'hsl(142 76% 36% / 0.3)'
                : 'hsl(var(--border))',
            p: 0.5,
            '& img': { objectFit: 'contain', borderRadius: '10px' },
          }}
        >
          <Typography sx={{ fontSize: '1.2rem', fontWeight: 700 }}>{name.charAt(0).toUpperCase()}</Typography>
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <Typography sx={{ color: 'hsl(var(--foreground))', fontWeight: 700, fontSize: '1rem', textTransform: 'capitalize' }}>
              {name}
            </Typography>
            {!hideStatusChips && isAuthenticated && hasValidAuth && (
              <Chip
                icon={<CheckCircleIcon size={14} />}
                label="Verified"
                size="small"
                sx={{ height: 22, backgroundColor: 'hsla(142, 76%, 36%, 0.15)', color: 'hsl(var(--severity-low))', fontWeight: 600, fontSize: '0.7rem', '& .MuiChip-icon': { color: 'hsl(var(--severity-low))' } }}
              />
            )}
            {!hideStatusChips && isAuthenticated && !hasValidAuth && hasAnyAuth && (
              <Chip
                icon={<ErrorOutlineIcon size={14} />}
                label="Pending"
                size="small"
                sx={{ height: 22, backgroundColor: 'hsla(38, 92%, 50%, 0.15)', color: 'hsl(var(--severity-medium))', fontWeight: 600, fontSize: '0.7rem', '& .MuiChip-icon': { color: 'hsl(var(--severity-medium))' } }}
              />
            )}
            {!hideStatusChips && isAuthenticated && isIngestEnabled && (
              <Chip
                label="Ingesting"
                size="small"
                sx={{
                  height: 22,
                  backgroundColor: 'hsl(var(--severity-low) / 0.15)',
                  color: 'hsl(var(--severity-low))',
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  border: '1px solid hsl(var(--severity-low) / 0.3)',
                }}
              />
            )}
          </Box>

          {categories && categories.length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {categories.slice(0, 3).map(cat => (
                <Chip
                  key={cat}
                  label={cat}
                  size="small"
                  sx={{ height: 18, fontSize: '0.6rem', fontWeight: 500, backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', textTransform: 'capitalize' }}
                />
              ))}
            </Box>
          )}
        </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0, flexWrap: 'wrap', ml: 'auto' }}>
            {showMcpButtons && (
              <McpSetupButtons
                appName={mcpAppName || name}
                appTitle={name}
                globalUrl={globalUrl}
                size="compact"
                theme={theme}
                colorMode={colorMode}
              />
            )}

            {onAdd && (
              <Button
                onClick={onAdd}
                variant="contained"
                size="small"
                sx={{
                  textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', borderRadius: 2, px: 1.5, py: 0, height: 28, minHeight: 28, whiteSpace: 'nowrap', flexShrink: 0,
                  bgcolor: 'hsl(var(--primary))', '&:hover': { bgcolor: 'hsl(var(--primary) / 0.85)' },
                }}
              >
                + Add
              </Button>
            )}

            {!onAdd && isAuthenticated && (
              <>
                {isIngestEnabled !== null && isIngestEnabled !== undefined && onIngestToggle && (
                  <AppIngestButton name={name} isIngestEnabled={isIngestEnabled} ingestLoading={ingestLoading} onIngestToggle={onIngestToggle} />
                )}

                {!isBuiltIn && isActivated !== null && onActivateToggle && (
                  <Button
                    onClick={onActivateToggle}
                    disabled={activateLoading}
                    variant={isActivated ? 'outlined' : 'contained'}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      fontSize: '0.72rem',
                      borderRadius: 2,
                      px: 1.5,
                      py: 0,
                      height: 28,
                      minHeight: 28,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      ...(isActivated
                        ? {
                            color: 'hsl(var(--muted-foreground))',
                            borderColor: 'hsl(var(--border))',
                            '&:hover': {
                              borderColor: 'hsl(var(--destructive))',
                              color: 'hsl(var(--destructive))',
                              bgcolor: 'hsla(var(--destructive) / 0.08)',
                            },
                          }
                        : {
                            bgcolor: 'hsl(var(--primary))',
                            '&:hover': { bgcolor: 'hsl(var(--primary) / 0.85)' },
                          }),
                      ...(highlightActivate
                        ? {
                            boxShadow: '0 0 0 0 hsla(var(--primary) / 0.6)',
                            animation: 'appTitleActivatePulse 1.1s ease-out infinite',
                            '@keyframes appTitleActivatePulse': {
                              '0%': { boxShadow: '0 0 0 0 hsla(var(--primary) / 0.55)' },
                              '70%': { boxShadow: '0 0 0 10px hsla(var(--primary) / 0)' },
                              '100%': { boxShadow: '0 0 0 0 hsla(var(--primary) / 0)' },
                            },
                          }
                        : {}),
                    }}
                  >
                    {activateLoading ? '…' : isActivated ? 'Deactivate' : 'Activate'}
                  </Button>
                )}
              </>
            )}
          </Box>
        </Box>
      </motion.div>
    </Box>
  );
}

/** Enable / disable ingest toggle for an app. Shared by the title header and
 *  the Related Usecases area so both render the identical control. */
export function AppIngestButton({
  name,
  isIngestEnabled,
  ingestLoading = false,
  onIngestToggle,
}: {
  name: string;
  isIngestEnabled: boolean;
  ingestLoading?: boolean;
  onIngestToggle: () => void;
}) {
  const [hoveredIngest, setHoveredIngest] = useState(false);
  return (
    <Tooltip
                title={
                  isIngestEnabled
                    ? `Click to disable direct ingestion for ${name}`
                    : `Enable ingestion of alerts and tickets from ${name} into Shuffle Security`
                }
              >
                <span>
                  <Button
                    onClick={onIngestToggle}
                    disabled={ingestLoading}
                    onMouseEnter={() => setHoveredIngest(true)}
                    onMouseLeave={() => setHoveredIngest(false)}
                    variant={isIngestEnabled ? 'contained' : 'outlined'}
                    size="small"
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      fontSize: '0.72rem',
                      borderRadius: 2,
                      px: 1.5,
                      py: 0,
                      height: 28,
                      minHeight: 28,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      ...(isIngestEnabled
                        ? {
                            bgcolor: hoveredIngest ? 'hsl(var(--destructive))' : 'hsl(var(--primary))',
                            color: hoveredIngest ? 'hsl(var(--destructive-foreground))' : 'hsl(var(--primary-foreground))',
                            '&:hover': {
                              bgcolor: 'hsl(var(--destructive))',
                              color: 'hsl(var(--destructive-foreground))',
                            },
                          }
                        : {
                            color: 'hsl(var(--foreground))',
                            borderColor: 'hsl(var(--border))',
                            '&:hover': {
                              borderColor: 'hsl(var(--primary))',
                              color: 'hsl(var(--primary))',
                              bgcolor: 'hsl(var(--primary) / 0.08)',
                            },
                          }),
                    }}
                  >
                    {ingestLoading
                      ? '…'
                      : isIngestEnabled
                      ? (hoveredIngest ? 'Disable ingest' : 'Ingest enabled')
                      : 'Enable ingest'}
                  </Button>
                </span>
              </Tooltip>
  );
}

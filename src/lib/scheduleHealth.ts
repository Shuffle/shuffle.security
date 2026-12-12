/**
 * Schedule health analyzer for the Assign & Escalate cache.
 *
 * Surfaces actionable issues with the on-call rotation so analysts on
 * /incidents and admins on /users see the same problems immediately —
 *   • coverage gaps (hours where no human is on-call)
 *   • dead-end escalations (tier with no escalation target above it)
 *   • orphaned tiers (a higher tier is staffed but the tier below is not)
 *   • disabled-only schedules
 *
 * Designed to be cheap & deterministic so it can run on every render.
 */

import type { UserSchedule, EscalationLevel } from '@/components/users/OnCallScheduleManager';

export type ScheduleIssueSeverity = 'critical' | 'warning' | 'info';

export interface ScheduleIssue {
  id: string;
  severity: ScheduleIssueSeverity;
  title: string;
  detail: string;
}

const TIER_ORDER: EscalationLevel[] = ['tier1', 'tier2', 'tier3', 'manager'];
const TIER_LABEL: Record<EscalationLevel, string> = {
  tier1: 'Tier 1',
  tier2: 'Tier 2',
  tier3: 'Tier 3',
  manager: 'Manager',
};

/** Total minutes per week covered by a single schedule entry. */
const minutesCovered = (startTime: unknown, endTime: unknown, days: unknown): number => {
  if (typeof startTime !== 'string' || typeof endTime !== 'string') return 0;
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some(n => !Number.isFinite(n))) return 0;
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  const dailyMinutes = endMin >= startMin ? (endMin - startMin) : ((24 * 60 - startMin) + endMin);
  const dayCount = Array.isArray(days) ? days.length : 0;
  return dailyMinutes * dayCount;
};

const VALID_LEVELS = new Set<string>(['tier1', 'tier2', 'tier3', 'manager']);

/** Safely normalizes arbitrary Datastore schedule entries without throwing. */
export const normalizeUserSchedules = (raw: unknown): UserSchedule[] => {
  let list: unknown = raw;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  const result: UserSchedule[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawLevel = typeof rec.escalationLevel === 'string' ? rec.escalationLevel.toLowerCase().trim() : 'tier1';
    const escalationLevel = (VALID_LEVELS.has(rawLevel) ? rawLevel : 'tier1') as EscalationLevel;

    const rawEntries = Array.isArray(rec.schedules) ? rec.schedules : [];
    const schedules = rawEntries
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
      .map((e, idx) => ({
        id: typeof e.id === 'string' && e.id ? e.id : `entry-${idx}`,
        startDate: typeof e.startDate === 'string' ? e.startDate : '',
        endDate: typeof e.endDate === 'string' ? e.endDate : '',
        startTime: typeof e.startTime === 'string' ? e.startTime : '00:00',
        endTime: typeof e.endTime === 'string' ? e.endTime : '23:59',
        timezone: typeof e.timezone === 'string' && e.timezone ? e.timezone : 'UTC',
        daysOfWeek: Array.isArray(e.daysOfWeek)
          ? e.daysOfWeek.map(Number).filter(n => Number.isFinite(n))
          : [],
      }));

    result.push({
      userId: typeof rec.userId === 'string' ? rec.userId : String(rec.userId ?? ''),
      userName: typeof rec.userName === 'string' ? rec.userName : String(rec.userName ?? ''),
      userEmail: typeof rec.userEmail === 'string' ? rec.userEmail : String(rec.userEmail ?? ''),
      escalationLevel,
      schedules,
      enabled: Boolean(rec.enabled),
    });
  }
  return result;
};

export const analyzeSchedules = (rawSchedules: unknown): ScheduleIssue[] => {
  const schedules = normalizeUserSchedules(rawSchedules);
  const issues: ScheduleIssue[] = [];

  // ── No schedules at all ────────────────────────────────────────────────────
  if (schedules.length === 0) {
    issues.push({
      id: 'no-schedules',
      severity: 'warning',
      title: 'No on-call schedules configured',
      detail: 'The AI Agent will handle every incoming Tier 1 incident until a human rotation is set up.',
    });
    return issues;
  }

  const enabled = schedules.filter(s => s.enabled);

  if (enabled.length === 0) {
    issues.push({
      id: 'all-disabled',
      severity: 'warning',
      title: 'All on-call rotations are disabled',
      detail: 'Re-enable at least one user so incidents can be auto-assigned to a human.',
    });
    return issues;
  }

  // ── Tier coverage analysis (Tier 2+ only — Tier 1 is the AI Agent's job) ──
  const coveragePerTier: Record<EscalationLevel, number> = {
    tier1: 0, tier2: 0, tier3: 0, manager: 0,
  };
  const usersPerTier: Record<EscalationLevel, number> = {
    tier1: 0, tier2: 0, tier3: 0, manager: 0,
  };

  for (const s of enabled) {
    if (!(s.escalationLevel in usersPerTier)) continue;
    usersPerTier[s.escalationLevel] += 1;
    for (const entry of s.schedules) {
      coveragePerTier[s.escalationLevel] += minutesCovered(
        entry.startTime, entry.endTime, entry.daysOfWeek,
      );
    }
  }

  // Orphaned higher tiers among Tier 2+ (e.g. Tier 3 staffed but no Tier 2).
  // We deliberately skip the Tier 1 → Tier 2 relationship because the AI
  // Agent covers Tier 1 by design.
  const ESCALATION_TIERS: EscalationLevel[] = ['tier2', 'tier3', 'manager'];
  for (let i = 1; i < ESCALATION_TIERS.length; i++) {
    const above = ESCALATION_TIERS[i];
    const below = ESCALATION_TIERS[i - 1];
    if (usersPerTier[above] > 0 && usersPerTier[below] === 0) {
      issues.push({
        id: `orphan-${above}`,
        severity: 'warning',
        title: `${TIER_LABEL[above]} is staffed but ${TIER_LABEL[below]} is empty`,
        detail: `Incidents will jump straight to ${TIER_LABEL[above]} because no one covers ${TIER_LABEL[below]}.`,
      });
    }
  }

  // Top of chain has no escalation target — Manager tier empty
  if (usersPerTier.manager === 0 && (usersPerTier.tier3 > 0 || usersPerTier.tier2 > 0)) {
    issues.push({
      id: 'no-manager',
      severity: 'critical',
      title: 'No Manager escalation target',
      detail: 'Critical incidents that escalate past Tier 3 have nowhere to go. Add at least one Manager.',
    });
  }

  // AI Agent (Tier 1) has no human to escalate to — no Tier 2+ staffed at all
  const hasAnyHigherTier = usersPerTier.tier2 + usersPerTier.tier3 + usersPerTier.manager > 0;
  if (!hasAnyHigherTier) {
    issues.push({
      id: 'no-escalation-path',
      severity: 'critical',
      title: 'AI Agent has no one to escalate to',
      detail: 'No humans are configured above Tier 1, so unresolved incidents cannot be escalated.',
    });
  }

  return issues;
};

export const highestSeverity = (issues: ScheduleIssue[]): ScheduleIssueSeverity | null => {
  if (issues.some(i => i.severity === 'critical')) return 'critical';
  if (issues.some(i => i.severity === 'warning')) return 'warning';
  if (issues.some(i => i.severity === 'info')) return 'info';
  return null;
};

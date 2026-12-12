import { describe, it, expect } from 'vitest';
import { analyzeSchedules, highestSeverity } from './scheduleHealth';
import type { UserSchedule, EscalationLevel } from '@/components/users/OnCallScheduleManager';

const makeSchedule = (
  userId: string,
  escalationLevel: EscalationLevel,
  opts?: { enabled?: boolean; startTime?: string; endTime?: string; daysOfWeek?: number[] },
): UserSchedule => ({
  userId,
  userName: `${userId}@example.com`,
  userEmail: `${userId}@example.com`,
  escalationLevel,
  enabled: opts?.enabled ?? true,
  schedules: [
    {
      id: `sched-${userId}`,
      startDate: '2025-01-01',
      endDate: '2030-12-31',
      startTime: opts?.startTime ?? '09:00',
      endTime: opts?.endTime ?? '17:00',
      timezone: 'UTC',
      daysOfWeek: opts?.daysOfWeek ?? [1, 2, 3, 4, 5],
    },
  ],
});

describe('analyzeSchedules (on-call & escalation health)', () => {
  it('warns when no schedules are configured', () => {
    const issues = analyzeSchedules([]);
    expect(issues.map((i) => i.id)).toEqual(['no-schedules']);
    expect(highestSeverity(issues)).toBe('warning');
  });

  it('warns when all schedules are disabled', () => {
    const issues = analyzeSchedules([
      makeSchedule('u1', 'tier1', { enabled: false }),
      makeSchedule('u2', 'tier2', { enabled: false }),
    ]);
    expect(issues.map((i) => i.id)).toEqual(['all-disabled']);
    expect(highestSeverity(issues)).toBe('warning');
  });

  it('flags critical no-escalation-path when only tier1 humans exist', () => {
    const issues = analyzeSchedules([makeSchedule('u1', 'tier1')]);
    expect(issues.some((i) => i.id === 'no-escalation-path' && i.severity === 'critical')).toBe(true);
    expect(highestSeverity(issues)).toBe('critical');
  });

  it('flags critical no-manager when tier2/tier3 exist without a manager', () => {
    const issues = analyzeSchedules([
      makeSchedule('u1', 'tier1'),
      makeSchedule('u2', 'tier2'),
    ]);
    expect(issues.some((i) => i.id === 'no-manager' && i.severity === 'critical')).toBe(true);
    expect(highestSeverity(issues)).toBe('critical');
  });

  it('warns on orphaned higher tiers (tier3 staffed without tier2)', () => {
    const issues = analyzeSchedules([
      makeSchedule('u1', 'tier3'),
      makeSchedule('u2', 'manager'),
    ]);
    expect(issues.some((i) => i.id === 'orphan-tier3' && i.severity === 'warning')).toBe(true);
    expect(highestSeverity(issues)).toBe('warning');
  });

  it('reports no issues when tier2, tier3, and manager are all staffed', () => {
    const issues = analyzeSchedules([
      makeSchedule('u1', 'tier2'),
      makeSchedule('u2', 'tier3'),
      makeSchedule('u3', 'manager'),
    ]);
    expect(issues).toEqual([]);
    expect(highestSeverity(issues)).toBeNull();
  });

  it('does not require human tier1 when tier2+manager are staffed (AI Agent covers tier1)', () => {
    const issues = analyzeSchedules([
      makeSchedule('u1', 'tier2'),
      makeSchedule('u2', 'manager'),
    ]);
    expect(issues).toEqual([]);
    expect(highestSeverity(issues)).toBeNull();
  });

  it('never crashes on malformed or corrupt datastore payloads', () => {
    expect(() => analyzeSchedules(null)).not.toThrow();
    expect(() => analyzeSchedules('not-valid-json')).not.toThrow();
    expect(() => analyzeSchedules({ bad: true })).not.toThrow();
    const issues = analyzeSchedules([
      null,
      123,
      { enabled: true, schedules: null, escalationLevel: 'custom_team' },
      { enabled: true, schedules: [{ startTime: 'bad', endTime: null, daysOfWeek: 'bad' }], escalationLevel: 'tier2' },
    ]);
    expect(Array.isArray(issues)).toBe(true);
    expect(issues.some((i) => i.id === 'no-manager')).toBe(true);
  });
});

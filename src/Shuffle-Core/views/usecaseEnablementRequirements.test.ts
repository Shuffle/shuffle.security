import { describe, expect, it } from 'vitest';
import { buildUsecaseEnablementRequirements } from './usecaseEnablementRequirements';

describe('buildUsecaseEnablementRequirements', () => {
  it('breaks down automatic ingestion requirements for SIEM alerts', () => {
    const res = buildUsecaseEnablementRequirements({
      flowId: 'siem_case_management_1',
      flowLabel: 'SIEM alerts',
      source: 'siem',
      sourceLabel: 'SIEM',
      target: 'case_management',
      targetLabel: 'Cases',
      automationLabel: 'Ingest Tickets',
      automationArea: 'automatic_ingestion',
      isAuthenticated: true,
      isEnabled: false,
      hasValidatedSource: true,
      validatedSourceApps: ['Wazuh'],
      isShuffleSourcedFlow: false,
      isSelfContained: false,
      linkedWorkflows: [],
      wiredAppNames: [],
      runtimeHealthy: true,
    });

    expect(res.items.map((i) => i.id)).toEqual([
      'source-auth',
      'ingest-workflow',
      'source-wired',
      'runtime-health',
    ]);
    expect(res.items[0].active).toBe(true);
    expect(res.items[1].active).toBe(false);
    expect(res.items[1].actionKind).toBe('toggle-usecase');
  });

  it('marks Host Monitoring active when a monitor is deployed', () => {
    const res = buildUsecaseEnablementRequirements({
      flowId: 'case_management_asset_management_monitors_1',
      flowLabel: 'Host Monitoring',
      source: 'asset_management',
      sourceLabel: 'Asset Management',
      target: 'case_management',
      targetLabel: 'Cases',
      isAuthenticated: true,
      isEnabled: false,
      hasValidatedSource: false,
      isShuffleSourcedFlow: false,
      isSelfContained: false,
      linkedWorkflows: [],
      wiredAppNames: [],
      runtimeHealthy: true,
    });

    expect(res.items).toHaveLength(2);
    expect(res.items[0].active).toBe(false);
    expect(res.items[0].actionKind).toBe('add-monitor');
  });

  it('requires destination app for Forward Tickets', () => {
    const res = buildUsecaseEnablementRequirements({
      flowId: 'case_management_cases_forward_1',
      flowLabel: 'Forward Tickets',
      source: 'case_management',
      sourceLabel: 'Cases',
      target: 'case_management',
      targetLabel: 'Cases',
      automationLabel: 'Forward Tickets',
      isAuthenticated: true,
      isEnabled: false,
      hasValidatedSource: false,
      isShuffleSourcedFlow: true,
      isSelfContained: false,
      linkedWorkflows: [{ id: 'wf-1', name: 'Forward Tickets' }],
      wiredAppNames: [],
      hasDestinationApp: false,
      runtimeHealthy: true,
    });

    expect(res.items.map((i) => i.active)).toEqual([true, false, true]);
    expect(res.items[1].actionKind).toBe('connect-destination');
  });

  it('surfaces runtime health failure even when workflow exists', () => {
    const res = buildUsecaseEnablementRequirements({
      flowId: 'case_management_assign_escalate_1',
      flowLabel: 'Assign & Escalate',
      source: 'case_management',
      sourceLabel: 'Cases',
      target: 'case_management',
      targetLabel: 'Cases',
      automationLabel: 'Assign & Escalate',
      isAuthenticated: true,
      isEnabled: true,
      hasValidatedSource: true,
      isShuffleSourcedFlow: true,
      isSelfContained: false,
      linkedWorkflows: [{ id: 'wf-2', name: 'Assign & Escalate' }],
      wiredAppNames: [],
      runtimeHealthy: false,
      runtimeProblemTitle: 'Runtime Location "onprem" is Offline',
    });

    expect(res.items[0].active).toBe(true);
    expect(res.items[1].active).toBe(false);
    expect(res.items[1].description).toContain('Offline');
  });
});

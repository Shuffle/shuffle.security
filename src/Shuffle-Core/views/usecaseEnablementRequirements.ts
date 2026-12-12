export type UsecaseRequirementActionKind =
  | 'connect-source'
  | 'connect-destination'
  | 'toggle-usecase'
  | 'add-monitor'
  | 'open-agents';

export interface UsecaseRequirementItem {
  id: string;
  label: string;
  description: string;
  active: boolean;
  tooltip?: string;
  actionKind?: UsecaseRequirementActionKind;
}

export interface UsecaseRequirementWorkflow {
  id?: string;
  name?: string;
  tags?: string[];
  triggers?: Array<{ status?: string; trigger_type?: string; app_name?: string; name?: string }>;
  actions?: Array<{ app_name?: string; name?: string; [key: string]: any }>;
}

export interface UsecaseRequirementInput {
  flowId: string;
  flowLabel: string;
  source?: string;
  sourceLabel?: string;
  target?: string;
  targetLabel?: string;
  automationLabel?: string;
  automationArea?: string;
  isComingSoon?: boolean;
  isAuthenticated: boolean;
  isEnabled: boolean;
  hasValidatedSource: boolean;
  validatedSourceApps?: string[];
  isShuffleSourcedFlow: boolean;
  isSelfContained: boolean;
  linkedWorkflows: UsecaseRequirementWorkflow[];
  wiredAppNames: string[];
  hasSourceAppWired?: boolean;
  hasDestinationApp?: boolean;
  hasNotificationWorkflow?: boolean;
  runtimeHealthy: boolean;
  runtimeProblemTitle?: string;
}

export interface UsecaseEnablementRequirements {
  title: string;
  subtitle: string;
  items: UsecaseRequirementItem[];
}

function isWebhookOnlyWorkflow(wf: UsecaseRequirementWorkflow): boolean {
  const name = (wf?.name || '').toLowerCase().trim();
  return name.endsWith('_webhook') || name === 'ingestion webhook';
}

function hasActiveTrigger(wf?: UsecaseRequirementWorkflow): boolean {
  if (!wf) return false;
  const triggers = Array.isArray(wf.triggers) ? wf.triggers : [];
  if (triggers.length === 0) return true;
  return triggers.some((t) => {
    const s = (t?.status || '').toLowerCase();
    return s !== 'stopped' && s !== 'disabled';
  });
}

export function buildUsecaseEnablementRequirements(
  input: UsecaseRequirementInput,
): UsecaseEnablementRequirements {
  const {
    flowId,
    flowLabel,
    source,
    sourceLabel = 'source',
    target,
    targetLabel = 'destination',
    automationLabel,
    automationArea,
    isComingSoon = false,
    isEnabled,
    hasValidatedSource,
    validatedSourceApps = [],
    isShuffleSourcedFlow,
    isSelfContained,
    linkedWorkflows,
    hasSourceAppWired = false,
    hasDestinationApp = false,
    hasNotificationWorkflow = false,
    runtimeHealthy,
    runtimeProblemTitle,
  } = input;

  const title = 'Enablement Requirements';
  const connectedList = validatedSourceApps.length > 0
    ? `Connected: ${validatedSourceApps.slice(0, 4).join(', ')}${validatedSourceApps.length > 4 ? ` (+${validatedSourceApps.length - 4})` : ''}`
    : `Authenticate and validate at least one ${sourceLabel} integration.`;

  const runtimeDesc = runtimeHealthy
    ? 'Workflow trigger is active and runtime location is online.'
    : (runtimeProblemTitle || 'Workflow trigger or runtime location needs attention.');

  if (isComingSoon) {
    const items: UsecaseRequirementItem[] = [];
    if (source && !isShuffleSourcedFlow) {
      items.push({
        id: 'source-auth',
        label: `Validated ${sourceLabel} tool`,
        description: connectedList,
        active: hasValidatedSource,
        actionKind: hasValidatedSource ? undefined : 'connect-source',
      });
    }
    items.push({
      id: 'template-available',
      label: 'Automated workflow template',
      description: 'This usecase template is not wired up for one-click enablement yet.',
      active: false,
    });
    return {
      title,
      subtitle: `One-click enablement for ${flowLabel} is coming soon. You can still connect ${sourceLabel} tools ahead of time.`,
      items,
    };
  }

  // 1. Automatic ingestion (Email reports, SIEM alerts, EDR alerts)
  if (
    automationArea === 'automatic_ingestion' &&
    target === 'case_management' &&
    flowId !== 'vulnerability_ingestion_1'
  ) {
    const ingestWf = linkedWorkflows.find((w) => !isWebhookOnlyWorkflow(w));
    const hasIngestWf = !!ingestWf;
    const triggerRunning = hasActiveTrigger(ingestWf);
    const sourceWired = isEnabled || (hasIngestWf && hasValidatedSource && hasSourceAppWired);

    return {
      title,
      subtitle: `Enabling wires your validated ${sourceLabel} tool into the "Ingest Tickets" workflow and starts alert collection.`,
      items: [
        {
          id: 'source-auth',
          label: `Validated ${sourceLabel} tool`,
          description: connectedList,
          active: hasValidatedSource,
          actionKind: hasValidatedSource ? undefined : 'connect-source',
        },
        {
          id: 'ingest-workflow',
          label: '"Ingest Tickets" workflow exists',
          description: hasIngestWf
            ? 'Shared ingestion workflow is present.'
            : `Generated automatically when you enable ${flowLabel}.`,
          active: hasIngestWf,
          actionKind: !hasIngestWf && hasValidatedSource ? 'toggle-usecase' : undefined,
        },
        {
          id: 'source-wired',
          label: `${sourceLabel} app wired into workflow`,
          description: sourceWired
            ? `${sourceLabel} actions are configured inside Ingest Tickets.`
            : `Click Enable once a ${sourceLabel} tool is validated to wire it in.`,
          active: sourceWired,
          actionKind: !sourceWired && hasValidatedSource ? 'toggle-usecase' : undefined,
        },
        {
          id: 'runtime-health',
          label: 'Trigger running & runtime online',
          description: hasIngestWf
            ? (triggerRunning ? runtimeDesc : 'The Ingest Tickets workflow trigger is stopped.')
            : 'Starts once the workflow is generated.',
          active: hasIngestWf && triggerRunning && runtimeHealthy,
        },
      ],
    };
  }

  // 2. Host Monitoring (presence-driven)
  if (flowId === 'case_management_asset_management_monitors_1') {
    return {
      title,
      subtitle: 'Host Monitoring becomes active as soon as at least one endpoint monitor is deployed and reporting.',
      items: [
        {
          id: 'monitor-deployed',
          label: 'At least 1 host monitor deployed',
          description: isEnabled
            ? 'Active host monitor detected on your endpoints.'
            : 'Deploy a Shuffle monitor agent to an endpoint to start collecting telemetry.',
          active: isEnabled,
          actionKind: isEnabled ? undefined : 'add-monitor',
        },
        {
          id: 'telemetry-streaming',
          label: 'Endpoint telemetry streaming',
          description: isEnabled
            ? 'Monitors are reporting host state and ready for response actions.'
            : 'Begins automatically once the first monitor connects.',
          active: isEnabled,
        },
      ],
    };
  }

  // 3. AI Incident Handling / Agent Response (category automation driven)
  if (
    flowId === 'case_management_agent_ai_incident_handling_1' ||
    flowId === 'case_management_agent_response_1'
  ) {
    return {
      title,
      subtitle: 'Enabling activates the "Run AI Agent" automation on the Incidents category so new cases are triaged automatically.',
      items: [
        {
          id: 'ai-category-automation',
          label: 'AI Agent enabled on Incidents',
          description: isEnabled
            ? 'Run AI Agent is active in Incidents category automations.'
            : 'Click Enable to attach the AI Agent to incoming incidents.',
          active: isEnabled,
          actionKind: isEnabled ? undefined : 'toggle-usecase',
        },
        {
          id: 'ai-tools-configured',
          label: 'Agent instructions & tools ready',
          description: 'Uses your configured agent prompts and approved integration tools.',
          active: isEnabled,
          actionKind: 'open-agents',
        },
      ],
    };
  }

  // 4. Notifications
  if (flowId === 'case_management_communication_1') {
    const wfReady = hasNotificationWorkflow;
    const destReady = isEnabled || hasDestinationApp;
    return {
      title,
      subtitle: 'Enabling links a notification workflow and wires at least one Communication or Cases tool to deliver incident alerts.',
      items: [
        {
          id: 'notification-workflow',
          label: 'Notification workflow selected',
          description: wfReady
            ? 'Configured in your organization notification defaults.'
            : 'Select a workflow above or click Enable to generate one.',
          active: wfReady,
          actionKind: wfReady ? undefined : 'toggle-usecase',
        },
        {
          id: 'destination-wired',
          label: 'Destination tool wired into workflow',
          description: destReady
            ? 'At least one Communication or Cases app is wired in.'
            : 'Add a destination tool (e.g. Slack, Teams, Email) to send notifications.',
          active: destReady,
          actionKind: destReady ? undefined : 'connect-destination',
        },
        {
          id: 'runtime-health',
          label: 'Workflow runtime healthy',
          description: wfReady ? runtimeDesc : 'Checked once a notification workflow is selected.',
          active: wfReady && runtimeHealthy,
        },
      ],
    };
  }

  // 5. Forward Tickets
  if (flowId === 'case_management_cases_forward_1') {
    const hasWf = linkedWorkflows.length > 0;
    const destReady = isEnabled || hasDestinationApp;
    return {
      title,
      subtitle: 'Enabling generates the "Forward Tickets" workflow and wires your destination tools so Shuffle can push cases outward.',
      items: [
        {
          id: 'forward-workflow',
          label: '"Forward Tickets" workflow exists',
          description: hasWf
            ? 'Forwarding workflow is present.'
            : 'Generated when you enable Forward Tickets.',
          active: hasWf,
          actionKind: hasWf ? undefined : 'toggle-usecase',
        },
        {
          id: 'destination-wired',
          label: 'Destination tool wired into workflow',
          description: destReady
            ? 'At least one destination app is wired into Forward Tickets.'
            : 'Add a Cases or Communication tool (e.g. Jira, ServiceNow, Slack) to forward to.',
          active: destReady,
          actionKind: destReady ? undefined : 'connect-destination',
        },
        {
          id: 'runtime-health',
          label: 'Workflow runtime healthy',
          description: hasWf ? runtimeDesc : 'Checked once the workflow is generated.',
          active: hasWf && runtimeHealthy,
        },
      ],
    };
  }

  // 6. Incident Routing Rules
  if (flowId === 'case_management_incident_routing_1') {
    const hasWf = linkedWorkflows.length > 0;
    return {
      title,
      subtitle: 'Enabling creates the routing workflow and hooks it into Incidents category automation so new cases follow your routing rules.',
      items: [
        {
          id: 'routing-workflow',
          label: 'Incident Routing workflow exists',
          description: hasWf
            ? 'Routing workflow is present.'
            : 'Generated automatically when you enable Incident Routing.',
          active: hasWf,
          actionKind: hasWf ? undefined : 'toggle-usecase',
        },
        {
          id: 'routing-hooked',
          label: 'Hooked into Incidents category automation',
          description: isEnabled
            ? 'Attached to Incidents automation settings.'
            : 'Must be linked in Incidents automation so incoming cases trigger routing.',
          active: isEnabled,
          actionKind: isEnabled ? undefined : 'toggle-usecase',
        },
        {
          id: 'runtime-health',
          label: 'Workflow runtime healthy',
          description: hasWf ? runtimeDesc : 'Checked once the workflow is generated.',
          active: hasWf && runtimeHealthy,
        },
      ],
    };
  }

  // 7. Self-contained / schedule-driven flows
  const isScheduleOrSelfContained =
    isSelfContained ||
    flowId === 'case_management_assign_escalate_1' ||
    flowId === 'case_management_schedules_notifications_1' ||
    flowId === 'vulnerability_ingestion_1' ||
    flowId === 'asset_management_case_management_vuln_1' ||
    source === 'threat_intel';

  if (isScheduleOrSelfContained) {
    const wfReady = linkedWorkflows.length > 0 || isEnabled;
    const wfName = automationLabel || flowLabel;
    const isThreatIntel = source === 'threat_intel';
    return {
      title,
      subtitle: isThreatIntel
        ? `Enabling seeds default threat feeds and IOC types, and starts the "${wfName}" workflow.`
        : `Enabling generates and activates the "${wfName}" workflow with no external source tool required.`,
      items: [
        {
          id: 'workflow-exists',
          label: `"${wfName}" workflow active`,
          description: wfReady
            ? 'Required automation workflow is generated and active.'
            : `Click Enable to generate the "${wfName}" workflow.`,
          active: wfReady,
          actionKind: wfReady ? undefined : 'toggle-usecase',
        },
        {
          id: 'runtime-health',
          label: 'Trigger running & runtime online',
          description: wfReady ? runtimeDesc : 'Starts once the workflow is generated.',
          active: wfReady && runtimeHealthy,
        },
      ],
    };
  }

  // 8. Standard Source -> Target usecases
  const wfReady = linkedWorkflows.length > 0 || isEnabled;
  const wfName = automationLabel || flowLabel;
  const items: UsecaseRequirementItem[] = [];

  if (source && !isShuffleSourcedFlow) {
    items.push({
      id: 'source-auth',
      label: `Validated ${sourceLabel} tool`,
      description: connectedList,
      active: hasValidatedSource,
      actionKind: hasValidatedSource ? undefined : 'connect-source',
    });
  }

  items.push({
    id: 'workflow-exists',
    label: `"${wfName}" workflow active`,
    description: wfReady
      ? `Workflow is generated for ${flowLabel}.`
      : `Click Enable to generate the "${wfName}" workflow.`,
    active: wfReady,
    actionKind: !wfReady && (hasValidatedSource || isShuffleSourcedFlow) ? 'toggle-usecase' : undefined,
  });

  items.push({
    id: 'runtime-health',
    label: 'Trigger running & runtime online',
    description: wfReady ? runtimeDesc : 'Starts once the workflow is generated.',
    active: wfReady && runtimeHealthy,
  });

  return {
    title,
    subtitle: `Enabling validates your ${sourceLabel} integration and generates the "${wfName}" workflow targeting ${targetLabel}.`,
    items,
  };
}

/**
 * UsecasesPage — host wrapper around the standalone Shuffle-Core
 * implementation. Injects host-owned slots (currently: the same Webhook
 * ingestion button used on /incidents) into the usecase detail view so
 * /usecases/siem_alerts and /usecases/edr_alerts expose the exact same
 * enable/disable control next to "Source".
 */
import { Usecases, API_CONFIG } from '@/Shuffle-Core';
import { WebhookIngestionButton, type WebhookIngestionInfo } from '@/components/incidents/WebhookIngestionButton';
import { useWebhookStatus } from '@/hooks/useWebhookStatus';
import { useVulnerabilityAutomationStatus, VULNERABILITY_WORKFLOW_LABELS } from '@/hooks/useVulnerabilityAutomationStatus';
import { VulnerabilityReadinessBanner } from '@/components/vulnerabilities/VulnerabilityReadinessBanner';
import { useWorkflows } from '@/hooks/useWorkflows';
import { DEFAULT_ROUTING_ENTITY_CATEGORY } from '@/components/settings/incidentRoutingDefaults';
import { DATASTORE_CATEGORY_OPTIONS } from '@/Shuffle-Core/components/DatastoreCategorySelect';
import { getRoutingAreaTitle } from '@/utils/routingWorkflowUtils';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from '@/lib/router-compat';
import { useSideload } from '@/components/lazy/sideload';
import { HostMonitoringDetailSlot } from '@/components/usecases/HostMonitoringDetailSlot';
import React, { lazy, Suspense, useState, useCallback, useEffect } from 'react';
import { setCachedWorkflows } from '@/Shuffle-Core/views/appsFetchCache';

// Tools that only appear inside one usecase's detail view or a dialog. They
// stay out of the first load so the usecase list is light, and are fetched in
// the background once the page is idle so they open without a wait.
const loadRoutingEditor = () =>
  import('@/components/settings/IncidentRoutingEditor').then((m) => ({ default: m.IncidentRoutingEditor }));
const loadPhoneWizard = () =>
  import('@/components/usecases/PhoneNotificationSetupWizard').then((m) => ({ default: m.PhoneNotificationSetupWizard }));
const loadMonitorsView = () => import('@/Shuffle-Core/views/monitors/MonitorsView');
const IncidentRoutingEditor = lazy(loadRoutingEditor);
const PhoneNotificationSetupWizard = lazy(loadPhoneWizard);
const MonitorsView = lazy(loadMonitorsView);

const DetailToolFallback = () => (
  <div className="flex items-center justify-center py-10 text-sm text-muted-foreground" role="status">
    Loading
  </div>
);

const WEBHOOK_FLOW_IDS = new Set(['siem_case_management_1', 'edr_case_management_1', 'email_case_management_1']);

/** Vulnerability usecases — they all read from the exact same status hook
 *  (`useVulnerabilityAutomationStatus`) as /vulnerabilities. */
const VULNERABILITY_FLOW_IDS = new Set([
  'asset_management_case_management_vuln_1',
  'vulnerability_ingestion_1',
]);

interface UsecasesPageProps {
  /** Server-rendered page details for this address; see the route files. */
  pageMeta?: { title?: string; description?: string; url?: string; image?: string; type?: string };
  isLoaded?: boolean;
  isLoggedIn?: boolean;
  userdata?: any;
  globalUrl?: string;
}

const UsecasesPage = (props: UsecasesPageProps = {}) => {
  const webhook = useWebhookStatus();
  const vulnAutomation = useVulnerabilityAutomationStatus();
  const { data: workflows = [], refetch } = useWorkflows();
  const themeContext = useTheme();
  const { userInfo, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [directAddHost, setDirectAddHost] = useState(false);
  useSideload(loadRoutingEditor, isAuthenticated);
  useSideload(loadPhoneWizard, isAuthenticated);
  useSideload(loadMonitorsView, isAuthenticated);
  // Category the routing-rules area is showing. The editor's dropdown and the
  // area title both read this, so switching category renames the area.
  const [routingCategory, setRoutingCategory] = useState<string>(DEFAULT_ROUTING_ENTITY_CATEGORY);

  useEffect(() => {
    if (workflows && workflows.length > 0) {
      setCachedWorkflows(workflows);
    }
  }, [workflows]);

  const handleToggled = useCallback(() => {
    vulnAutomation.refresh();
    refetch();
  }, [vulnAutomation, refetch]);

  const renderEndpointSlot = useCallback(({ flowId, side }: { flowId: string; flowLabel: string; side: 'source' | 'destination' }) => {
    if (side !== 'source') return null;
    if (VULNERABILITY_FLOW_IDS.has(flowId)) {
      const vulnInfo: WebhookIngestionInfo = {
        url: vulnAutomation.webhook.url ?? null,
        exists: vulnAutomation.webhook.exists,
        enabled: vulnAutomation.webhook.active,
        workflowId: null,
      };
      return {
        node: (
          <WebhookIngestionButton
            webhook={vulnInfo}
            workflowLabel={VULNERABILITY_WORKFLOW_LABELS.webhook}
            onToggled={() => vulnAutomation.refresh()}
          />
        ),
        enabled: vulnAutomation.webhook.active,
      } as any;
    }
    if (!WEBHOOK_FLOW_IDS.has(flowId)) return null;
    const info: WebhookIngestionInfo = {
      url: webhook.url ?? null,
      exists: webhook.exists,
      enabled: webhook.enabled,
      workflowId: null,
    };
    return {
      node: <WebhookIngestionButton webhook={info} onToggled={() => refetch()} />,
      enabled: !!webhook.enabled,
    } as any;
  }, [vulnAutomation, webhook, refetch]);

  // The routing area title follows the selected category: "Incident Routing
  // Rules" for incidents, "Vulnerability Routing Rules" for vulnerabilities.
  const routingEntity = DATASTORE_CATEGORY_OPTIONS.find((o) => o.category === routingCategory);
  const renderUsecaseDetailTitle = useCallback(({ flowId }: { flowId: string; flowLabel: string }) => {
    if (flowId !== 'case_management_incident_routing_1') return undefined;
    return getRoutingAreaTitle(routingEntity);
  }, [routingEntity]);

  const renderUsecaseDetailSlot = useCallback(({ flowId, onOpenModal }: any) => {
    if (VULNERABILITY_FLOW_IDS.has(flowId)) {
      // Exact same readiness checker as /vulnerabilities.
      return <VulnerabilityReadinessBanner status={vulnAutomation} />;
    }
    if (flowId === 'case_management_incident_routing_1') {
      // Same component used on /preferences — single source of truth so
      // changes apply in both places. The drawer has no paper of its own,
      // so the editor drops its card styling here too. The category lives up
      // here so the area title can follow it.
      return (
        <Suspense fallback={<DetailToolFallback />}>
          <IncidentRoutingEditor
            forceShow
            borderless
            entityCategory={routingCategory}
            onCategoryChange={setRoutingCategory}
          />
        </Suspense>
      );
    }
    if (flowId === 'case_management_schedules_notifications_1') {
      return (
        <Suspense fallback={<DetailToolFallback />}>
          <PhoneNotificationSetupWizard
            onWorkflowNavigate={(wfId) => navigate(`/workflows/${wfId}`)}
          />
        </Suspense>
      );
    }
    if (flowId === 'case_management_asset_management_monitors_1') {
      return (
        <HostMonitoringDetailSlot
          onDeployClick={() => {
            if (!isAuthenticated) {
              navigate(`/login?view=${encodeURIComponent('/monitors?add_host=true')}`);
              return;
            }
            if (onOpenModal) onOpenModal('add-host');
            else setDirectAddHost(true);
          }}
          onManageClick={() => navigate('/monitors')}
        />
      );
    }
    return null;
  }, [vulnAutomation, navigate, isAuthenticated, routingCategory]);

  const renderUsecaseActionModal = useCallback(({ modal, open, onClose }: {
    modal: string;
    flowId: string;
    flowLabel: string;
    open: boolean;
    onClose: () => void;
  }) => {
    // Embed the same Add Host dialog from /monitors directly in the
    // usecase sidebar so users can deploy a monitor without navigating.
    if (modal !== 'add-host' || !open) return null;
    return (
      <Suspense fallback={null}>
        <MonitorsView mode="add-host-dialog" onClose={onClose} />
      </Suspense>
    );
  }, []);

  return (
    <>
      <Usecases
        // The library needs the *resolved* light/dark value: handing it the raw
        // mode ("system") leaves its scope on light tokens while the page itself
        // is dark, so the usecase cards render white on a dark background.
        theme={themeContext.resolvedTheme}
        globalUrl={API_CONFIG.baseUrl}
        userdata={userInfo}
        isLoggedIn={isAuthenticated}
        isLoaded={!isLoading}
        workflows={workflows}
        onToggled={handleToggled}
        {...props}
        renderEndpointSlot={renderEndpointSlot}
        renderUsecaseDetailSlot={renderUsecaseDetailSlot}
        renderUsecaseDetailTitle={renderUsecaseDetailTitle}
        renderUsecaseActionModal={renderUsecaseActionModal}
      />
      {directAddHost && (
        <Suspense fallback={null}>
          <MonitorsView mode="add-host-dialog" onClose={() => setDirectAddHost(false)} />
        </Suspense>
      )}
    </>
  );
};

export default UsecasesPage;

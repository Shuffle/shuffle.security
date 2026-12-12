import { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { API_CONFIG, AgentsView } from '@/Shuffle-MCPs';
import { AppSearchDrawer, AppDetailDrawer } from '@/components/lazy/drawers';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import PermissionsPanel from '@/components/agent/PermissionsPanel';
import MonitorsView from '@/Shuffle-Core/views/monitors/MonitorsView';
import { useUsecaseAgentFilters } from '@/hooks/useUsecaseAgentFilters';
import { useHostMonitorCount } from '@/hooks/useHostMonitorCount';
import { useRealIncidentCount } from '@/hooks/useRealIncidentCount';

/** /agents route wrapper — injects userdata so AgentsView's Local LLM panel can fetch sync_features. */
export const AgentsRoute = () => {
  const { resolvedTheme } = useTheme();
  const { userInfo, isAuthenticated, isLoading } = useAuth();
  const usecaseFilters = useUsecaseAgentFilters();
  const navigate = useNavigate();
  const hostMonitorCount = useHostMonitorCount();
  const incidentCount = useRealIncidentCount();
  const [addHostOpen, setAddHostOpen] = useState(false);
  const userdata = userInfo ? {
    id: userInfo.id,
    username: userInfo.username,
    support: userInfo.support,
    active_org: userInfo.active_org,
    sync_features: (userInfo as any).sync_features,
  } : undefined;
  return (
    <>
      <AgentsView
        globalUrl={API_CONFIG.baseUrl}
        theme={resolvedTheme}
        userdata={userdata as any}
        isLoaded={!isLoading}
        isLoggedIn={isAuthenticated}
        permissionsSlot={<PermissionsPanel compact />}
        usecaseFilters={usecaseFilters}
        renderToolDrawer={(p: any) => <AppSearchDrawer {...(p as any)} />}
        renderAppDetailDrawer={(p: any) => <AppDetailDrawer {...(p as any)} />}
        presetCtas={{
          'host-monitor-control': {
            show: hostMonitorCount === 0,
            message: 'No host monitors are registered yet. Deploy one to let the agent act on hosts.',
            actionLabel: 'Add host monitor',
            onAction: () => setAddHostOpen(true),
          },
          'incident-response': {
            show: incidentCount === 0,
            message: 'No incidents have been ingested yet. Connect a source so the agent has something to triage.',
            actionLabel: 'Set up ingestion',
            onAction: () => navigate('/usecases'),
          },
        }}
      />
      {addHostOpen && (
        <MonitorsView
          mode="add-host-dialog"
          onClose={() => setAddHostOpen(false)}
        />
      )}
    </>
  );
};

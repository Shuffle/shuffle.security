/**
 * Local Singul Library — fully self-contained.
 * No host-app `@/` imports remain inside this folder (assets aside).
 */

export { safeRandomUUID, uuid, installCryptoRandomUuidPolyfill } from '@/Shuffle-Core/uuid';
export { copyToClipboard, fallbackCopyToClipboard, installClipboardPolyfill } from '@/Shuffle-MCPs/clipboard';
import '@/lib/browser-shims';
export type { ShuffleTheme } from '@/Shuffle-MCPs/withMcpTheme';
import { VERIFIED_BUILTIN_APPS } from '@/Shuffle-MCPs/components/AgentUI';
import { ASK_AI_PANEL_WIDTH_STORAGE_KEY, MIN_ASK_AI_PANEL_WIDTH, MAX_ASK_AI_PANEL_WIDTH } from '@/Shuffle-MCPs/components/AskAiSidePanel';

export type { ShuffleHostProps } from '@/Shuffle-Core/host-props';

export { AiAgentPromptsEditor } from "./themed/AiAgentPromptsEditor";
export type { AiAgentPromptsEditorProps } from '@/Shuffle-Core/components/AiAgentPromptsEditor';
export { ShufflePipelinesBanner } from "./themed/ShufflePipelinesBanner";
export { AppTitleHeader } from "./themed/AppTitleHeader";
export type { AppTitleHeaderProps } from '@/Shuffle-Core/components/AppTitleHeader';
export { AppAuthSection } from "./themed/AppAuthSection";
export type { AppAuthSectionProps } from '@/Shuffle-Core/components/AppAuthSection';
export { TryMcpSection } from "./themed/TryMcpSection";
export type { TryMcpSectionProps } from '@/Shuffle-Core/views/TryMcpSection';
export { SingulActionsPreview } from "./themed/SingulActionsPreview";
export { AgentUI } from "./themed/AgentUI";
export type {
  AgentUIProps,
  AgentUIApp,
  AgentUIView,
  ToolDrawerRenderProps,
  AppDetailDrawerRenderProps,
} from '@/Shuffle-MCPs/components/AgentUI';
export { VERIFIED_BUILTIN_APPS } from '@/Shuffle-MCPs/components/AgentUI';
// Chat tab: events a host showing the workflow can listen to
export { AGENT_WORKFLOW_CHANGED_EVENT, AGENT_FOCUS_NODE_EVENT, AGENT_OPEN_EXECUTION_EVENT } from '@/Shuffle-MCPs/agentChat';
export type { AgentWorkflowChangedDetail, AgentFocusNodeDetail, AgentOpenExecutionDetail } from '@/Shuffle-MCPs/agentChat';
export { AgentPresets } from "./themed/AgentPresets";
export { AGENT_PRESETS } from '@/Shuffle-Core/components/AgentPresets';
export type { AgentPreset, AgentPresetsProps } from '@/Shuffle-Core/components/AgentPresets';
export { AgentPromptPrefixChip } from '@/Shuffle-MCPs/components/AgentPromptPrefixChip';
export type { AgentPromptPrefixChipProps } from '@/Shuffle-MCPs/components/AgentPromptPrefixChip';
export {
  useAgentPromptPrefix,
  AGENT_PROMPT_PREFIX_CATEGORY,
  DEFAULT_AGENT_PROMPT_PREFIX,
} from '@/Shuffle-MCPs/useAgentPromptPrefix';
export type { UseAgentPromptPrefixOptions } from '@/Shuffle-MCPs/useAgentPromptPrefix';
export { AgentRunDrawer } from "./themed/AgentRunDrawer";
export type { AgentRunDrawerProps, AgentRunDrawerTab } from '@/Shuffle-MCPs/components/AgentRunDrawer';
export { AskAiButton } from "./themed/AskAiButton";
export type { AskAiButtonProps } from '@/Shuffle-MCPs/components/AskAiButton';
export { AskAiDrawer } from "./themed/AskAiDrawer";
export type { AskAiDrawerProps } from '@/Shuffle-MCPs/components/AskAiDrawer';
export { AskAiSidePanel } from "./themed/AskAiSidePanel";
export type { AskAiSidePanelProps } from '@/Shuffle-MCPs/components/AskAiSidePanel';
export {
  ASK_AI_PANEL_WIDTH_STORAGE_KEY,
  MIN_ASK_AI_PANEL_WIDTH,
  MAX_ASK_AI_PANEL_WIDTH,
} from '@/Shuffle-MCPs/components/AskAiSidePanel';
export { AskAiWidget } from "./themed/AskAiWidget";
export type { AskAiWidgetProps } from '@/Shuffle-MCPs/components/AskAiWidget';
export { ApiCallViewer } from "./themed/ApiCallViewer";
export type { ApiCallViewerProps, ApiCallConfig } from '@/Shuffle-Core/components/ApiCallViewer';
export { HighlightedFileEditor } from "./themed/HighlightedFileEditor";
export { HighlightedFileEditor as CodeBlockEditor } from "./themed/HighlightedFileEditor";
export { detectCodeLanguage, highlightCodeSnippet } from '@/Shuffle-Core/components/HighlightedFileEditor';
export type { HighlightedFileEditorProps, CodeBlockEditorProps, CodeBlockLanguage } from '@/Shuffle-Core/components/HighlightedFileEditor';
export {
  useContextAwareAgent,
  AGENT_DRAWER_OPEN_EVENT,
  AGENT_DRAWER_CLOSE_EVENT,
  AGENT_DRAWER_STATE_EVENT,
} from '@/Shuffle-MCPs/components/AskAiWidget';
export {
  registerAgentContextRule,
  getAgentContextRules,
  resolveAgentContext,
  getPageContextChoice,
  setPageContextChoice,
  clearPageContextChoice,
  DEFAULT_AGENT_CONTEXT_RULES,
  matchRoutePattern,
  isAgentRoute,
  getActivePageEntityName,
} from '@/Shuffle-MCPs/agentContextRegistry';
export type {
  AgentContextRule,
  AgentResolvedContext,
  AgentContextApp,
  PageContextChoice,
} from '@/Shuffle-MCPs/agentContextRegistry';
export { AgentActivityList } from "./themed/AgentActivityList";
export type { AgentActivityListProps } from '@/Shuffle-MCPs/components/AgentActivityList';
export { AgentExecutionDrawer } from "./themed/AgentExecutionDrawer";
export type { AgentExecutionDrawerProps } from '@/Shuffle-MCPs/components/AgentExecutionDrawer';
export { AgentsView } from "./themed/AgentsView";
export { AgentsView as default } from "./themed/AgentsView";
export type { AgentsViewProps } from '@/Shuffle-MCPs/views/AgentsView';
export { AgentRunDiagnosisBanner } from "./themed/AgentRunDiagnosisBanner";
export { LocalLLMConfig } from "./themed/LocalLLMConfig";
export type { LocalLLMConfigProps, AgentLocalModel, LocalLLMTestResult } from '@/Shuffle-Core/components/LocalLLMConfig';
export { useAppAuthFlow } from '@/Shuffle-Core/useAppAuthFlow';
export {
  parseRunResult,
  getFailureInfo,
  hasOutputWarning,
  diagnoseOutputWarning,
} from '@/Shuffle-MCPs/agentDiagnosis';
export type {
  DiagnosableRun,
  DiagnosisEvidence,
  OutputDiagnosis,
} from '@/Shuffle-MCPs/agentDiagnosis';
export { searchAgentActivity, scheduleAgentRun } from '@/Shuffle-MCPs/agentActivity';
export { DEMO_AGENT_RUNS } from '@/Shuffle-MCPs/demoAgentActivity';
export type {
  AgentRun,
  AgentRunResult,
  AgentDecision,
  AgentActivityResponse,
  AgentActivityParams,
} from '@/Shuffle-MCPs/agentActivity';
export { useAppLookup } from '@/Shuffle-Core/useAppLookup';
export type { AppLookupResult } from '@/Shuffle-Core/useAppLookup';
export {
  resolveApp,
  resolveApps,
  seedResolvedApp,
  invalidateResolvedApps,
} from '@/Shuffle-MCPs/resolveApp';
export type { ResolvedApp } from '@/Shuffle-MCPs/resolveApp';
export { IntegrationStatus, refreshAllIntegrationStatus } from '@/Shuffle-Core/components/IntegrationStatus';
export { useAppAuth } from '@/Shuffle-Core/useAppAuth';
export { AppDetailProvider, useAppDetail, useAppDetailOptional } from '@/Shuffle-Core/AppDetailContext';
export { API_CONFIG, getApiUrl, getAuthHeader, isCloud, isOnprem, isCloudDomain, isShuffleCloudDomain, isShuffleSecurityBackend, mapCloudRegionUrl, shuffleFetch, setHostBaseUrl, getHostBaseUrl, setRegionUrl, resetRegionUrl, applyRegionFromPayload } from '@/Shuffle-Core/api';
export { useSyncHostBaseUrl } from '@/Shuffle-Core/useSyncHostBaseUrl';
export { installFetchBreaker, registerProtectedOrigin } from '@/Shuffle-Core/fetchBreaker';
export { setToastImpl, toast } from '@/Shuffle-Core/toast';
export type {
  AlgoliaSearchApp,
  AppSelectedEvent,
  AppAuthentication,
  CustomStyles,
  ShuffleMCPProps,
} from '@/Shuffle-Core/shuffle-mcp.helpers';

// ---------------------------------------------------------------------------
// Re-exports consumed by @shuffleio/shuffle-core (and other downstream apps).
// Keep this block in sync when Shuffle-Core starts importing new symbols.
// ---------------------------------------------------------------------------

// AgentIcon
export { default as AgentIcon } from '@/Shuffle-Core/components/AgentIcon';

// Auth configuration UI + types
export { AppAuthConfig, AppAuthCard } from '@/Shuffle-Core/components/AppAuthConfig';
export type {
  AuthStatus,
  AppAuthState,
  ApiAuthEntry,
  AppAuthCardProps,
} from '@/Shuffle-Core/components/AppAuthConfig';

// Datastore helpers
export {
  setRuntimeOrgId,
  setDatastoreItem,
  setDatastoreItems,
  getDatastoreItem,
  getDatastoreItemPublic,
  getDatastoreByCategory,
  getDatastorePageSize,
  filterItemsByCategory,
  deleteDatastoreItem,
  deleteDatastoreItems,
  DATASTORE_CATEGORIES,
} from '@/Shuffle-Core/datastore';
export type {
  DatastoreItem,
  CategoryAutomation,
  CategoryConfig,
  DatastoreResponse,
  DatastoreDiagnostics,
} from '@/Shuffle-Core/datastore';

// Ingestion detection
export {
  EMAIL_APP_PATTERNS,
  CASES_PATTERNS,
  EDR_PATTERNS,
  SIEM_PATTERNS,
  THREAT_INTEL_PATTERNS,
  COMMUNICATION_PATTERNS_NAMES,
  VULN_SCANNER_PATTERNS,
  INGEST_TICKETS_WORKFLOW_NAME,
  FORWARD_TICKETS_WORKFLOW_NAME,
  isEmailApp,
  isThreatIntelApp,
  isVulnScannerApp,
  isIngestionApp,
  normalizeAppName,
  getIngestionCategory,
  extractActionAppNames,
  extractWorkflowAppNames,
  extractWorkflowActionAppNames,
  extractValidatedIngestionApps,
  findIngestTicketsWorkflow,
  findForwardTicketsWorkflow,
  isWorkflowScheduleStopped,
} from '@/Shuffle-Core/ingestionDetection';
export type {
  IngestionCategory,
  ValidatedIngestionApp,
} from '@/Shuffle-Core/ingestionDetection';

// Apps cache
export {
  fetchApps,
  fetchAppsViaApiConfig,
  invalidateAppsCache,
} from '@/Shuffle-Core/appsCache';
export type { FetchAppsOptions } from '@/Shuffle-Core/appsCache';

// Usage bar — reusable quota indicator for app runs, agent tokens, etc.
export { UsageBar } from '@/Shuffle-Core/components/UsageBar';
export type { UsageBarProps } from '@/Shuffle-Core/components/UsageBar';

export { ShuffleMarkdown, default as Markdown } from '@/Shuffle-Core/components/Markdown';
export { VideoEmbed, resolveVideoUrl } from '@/Shuffle-Core/components/VideoEmbed';
export { MarkdownJsonBlock } from '@/Shuffle-Core/components/Markdown';

// Connected sources service
export {
  MAX_AUTO_ASSIGNED_TOOLS,
  resolveConnectedTools,
  mergeConnectedTools,
  getCachedConnectedTools,
  setCachedConnectedTools,
  fetchConnectedTools,
} from '@/Shuffle-MCPs/connectedSourcesService';
export type { ConnectedToolApp } from '@/Shuffle-MCPs/connectedSourcesService';

// Support escalation
export {
  buildSupportEscalationUrl,
  openSupportEscalation,
  resolveContactUserInfo,
} from '@/Shuffle-MCPs/supportEscalation';
export type {
  SupportEscalationContext,
  ResolvedContactUserInfo,
} from '@/Shuffle-MCPs/supportEscalation';
export {
  ShuffleMcpThemeProvider,
  type ShuffleMcpColorMode,
  type ShuffleTokenStyle,
  darkTokenStyle,
  lightTokenStyle,
  ensureShuffleMcpStyles,
} from '@/Shuffle-MCPs/ShuffleMcpThemeProvider';

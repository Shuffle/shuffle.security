/**
 * Shuffle-Core — standalone React surfaces extracted from the Shuffle
 * Security host app.
 *
 * Layout:
 *   views/        Page-level surfaces (FormInput, Usecases, UsecaseAlluvialDiagram)
 *   components/   Reusable building blocks (EditWorkflow, RecentWorkflow, stubs)
 *   api.ts        Standalone API helpers — KEEP IN SYNC with src/Shuffle-MCPs/api.ts
 *
 * Every exported view/component is wrapped in `ShuffleCoreThemeProvider`
 * ensuring unified theming and token styles matching Shuffle Security.
 */

import type { UsecaseDrawerProps } from "./views/Usecases";
import type { LoginPageProps } from "./views/LoginPage";
import type { AdminSetupProps } from "./views/AdminSetup";

export type { ShuffleTheme } from "./withTheme";
export { Usecases } from "./themed/Usecases";
export { UsecaseDrawer } from "./themed/UsecaseDrawer";
export type { UsecaseDrawerProps };
export { UsecaseAlluvialDiagram } from "./themed/UsecaseAlluvialDiagram";
export { FormInput } from "./themed/FormInput";
export { EditWorkflow } from "./themed/EditWorkflow";
export { RecentWorkflow } from "./themed/RecentWorkflow";
export { AutomationDashboard } from "./themed/AutomationDashboard";
export { DashboardOverview } from "./themed/DashboardOverview";
export { AgentsDashboard } from "./themed/AgentsDashboard";
export { VulnerabilitiesDashboard } from "./themed/VulnerabilitiesDashboard";
export { CustomDashboard } from "./themed/CustomDashboard";
export { CombinedDashboard } from "./themed/CombinedDashboard";
export { Billing } from "./themed/Billing";
export { TenantManagement } from "./themed/TenantManagement";
export { LoginPage } from "./themed/LoginPage";
export { AdminSetup } from "./themed/AdminSetup";
export type { LoginPageProps, AdminSetupProps };
export type { TenantManagementProps } from "./views/TenantManagement";
export type { AutomationDashboardProps } from "./components/dashboard/AutomationDashboard";
export type { AgentsDashboardProps } from "./components/dashboard/AgentsDashboard";
export type { VulnerabilitiesDashboardProps } from "./components/dashboard/VulnerabilitiesDashboard";
export type { CustomDashboardProps } from "./components/dashboard/CustomDashboard";
import type { CreateDashboardDialogProps, WidgetEditorDialogProps, DashboardJsonDialogProps } from "./components/dashboard/CustomDashboardEditorDialog";
export { CreateDashboardDialog } from "./themed/CreateDashboardDialog";
export { WidgetEditorDialog } from "./themed/WidgetEditorDialog";
export { DashboardJsonDialog } from "./themed/DashboardJsonDialog";
export type {
  CreateDashboardDialogProps,
  WidgetEditorDialogProps,
  DashboardJsonDialogProps,
};
export {
  isCustomDashboardAdmin,
  isCustomDashboardTab,
  toCustomDashboardTab,
  fromCustomDashboardTab,
  createStarterCustomDashboard,
  validateCustomDashboardConfig,
  BUILTIN_METRICS,
  KNOWN_DATASTORE_CATEGORIES,
  VISUALIZATION_OPTIONS,
  WIDGET_SPAN_OPTIONS,
  type CustomDashboardConfig,
  type CustomDashboardWidget,
  type CustomWidgetDataSource,
  type CustomWidgetVisualization,
  type CustomDashboardTab,
  type WidgetSpan,
  type BuiltinMetricId,
} from "./components/dashboard/customDashboardTypes";
export {
  useCustomDashboards,
  type UseCustomDashboardsOptions,
  type UseCustomDashboardsResult,
} from "./hooks/useCustomDashboards";
export type {
  CombinedDashboardProps,
  DashboardTab,
  BuiltinDashboardTab,
} from "./components/dashboard/CombinedDashboard";
export {
  DASHBOARD_TABS,
  TAB_LABELS,
} from "./components/dashboard/CombinedDashboard";
export { AUTOMATION_RANGE_OPTIONS } from "./components/dashboard/AutomationDashboard";

// Report export — section picker, on-demand data loading and PDF assembly.
// The dashboards use it through CombinedDashboard; any other Shuffle-Core
// surface or host app can render the picker with its own button and assemble
// the PDF itself with buildSectionTable + buildReportPdf.
import type { ExportReportDialogProps } from "./components/dashboard/ExportReportDialog";
export { ExportReportDialog } from "./themed/ExportReportDialog";
export type { ExportReportDialogProps };
export { DEFAULT_REPORT_SECTIONS } from "./components/dashboard/ExportReportDialog";
export {
  REPORT_SECTIONS,
  REPORT_GROUPS,
  visibleReportSections,
  buildSectionTable,
  drawTable,
  buildReportPdf,
  getChildTenants,
} from "./components/dashboard/exportReport";
export type {
  ReportSectionId,
  ReportSectionDef,
  ReportGroupId,
  ReportTable,
  ReportContext,
  ReportPdfOptions,
} from "./components/dashboard/exportReport";
export {
  buildDashboardPdf,
  captureNode,
} from "./components/dashboard/exportDashboardPdf";
export type {
  DashboardStatsSummary,
  BuildDashboardPdfOptions,
} from "./components/dashboard/exportDashboardPdf";

export type { ShuffleCoreHostProps } from "./types/host-props";

export { Usecases as default } from "./themed/Usecases";

export { usePageMeta } from "./usePageMeta";
export { toast, setToastImpl } from "./toast";
export {
  API_CONFIG,
  API_ENDPOINTS,
  getApiUrl,
  getAuthHeader,
  isCloudDomain,
  isShuffleCloudDomain,
  mapCloudRegionUrl,
  shuffleFetch,
  setRegionUrl,
  resetRegionUrl,
  applyRegionFromPayload,
  setHostBaseUrl,
  getHostBaseUrl,
  getShuffleCoreBaseUrl,
  getShuffleCoreUrl,
  getShuffleCoreWorkflowUrl,
  getShuffleSecurityBaseUrl,
  getShuffleSecurityUrl,
  SHUFFLE_AUTOMATION_URL,
} from "./api";
export { useSyncHostBaseUrl } from "./useSyncHostBaseUrl";
export { installFetchBreaker, registerProtectedOrigin } from "./fetchBreaker";

// Onboarding flow — shared between Shuffle Core and Shuffle Security.
export { OnboardingFlow } from "./themed/OnboardingFlow";
export { ProductChoiceStep } from "./themed/ProductChoiceStep";
export type { OnboardingFlowProps, OnboardingProduct } from "./onboarding";

// Add-app modal — shared between Shuffle Core and Shuffle Security.
export { AddAppDialog } from "./themed/AddAppDialog";
export { AddAppButton } from "./themed/AddAppButton";
export type {
  AddAppDialogProps,
  AddAppButtonProps,
} from "./components/AddAppDialog";

// Workflow run explorer — shared between Shuffle Automation and Shuffle Security.
export { WorkflowRunExplorer } from "./themed/WorkflowRunExplorer";
export { WorkflowRunExplorerDrawer } from "./themed/WorkflowRunExplorerDrawer";
export type {
  WorkflowRunExplorerProps,
  WorkflowRunExplorerDrawerProps,
  WorkflowExecution,
} from "./components/WorkflowRunExplorer";

// Category automations dialog — shared between Shuffle Core and Shuffle Security.
export { CategoryAutomationsDialog } from "./themed/CategoryAutomationsDialog";
export type { CategoryAutomationsDialogProps } from "./components/CategoryAutomationsDialog";

// Notifications drawer — usable anywhere in the platform.
export { NotificationsDrawer } from "./themed/NotificationsDrawer";
export { NOTIFICATIONS_OPEN_EVENT } from "./components/notificationsEvents";
export type {
  NotificationsDrawerProps,
  ExecutionNotification,
} from "./components/NotificationsDrawer";

// Docs landing page (content area only; the host supplies navbar/sidebar/links).
export { DocsLanding } from "./themed/DocsLanding";
export type {
  DocsLandingProps,
  DocsLandingHeroApp,
} from "./views/docs/DocsLanding";
export {
  DOC_GROUPS,
  DOC_LABEL_OVERRIDES,
  START_HERE,
  getDocGroup,
  getDocDisplayLabel,
  groupDocs,
  normalizeSlug,
} from "./views/docs/docGroups";
export type {
  DocGroupDefinition,
  DocGroupId,
  DocListEntry,
  StartHereCard,
} from "./views/docs/docGroups";

// Unified Search Dialog (Command Palette) — shared between Shuffle Core and Shuffle Security
export { SearchDialog } from "./themed/SearchDialog";
export { SEARCH_OPEN_EVENT } from "./components/searchEvents";
export {
  BASE_NAV_ITEMS,
  SYNONYM_MAP,
  getSynonymsForQuery,
  algoliaDocToItem,
} from "./lib/searchModel";
export type {
  SearchResult,
  NavResult,
  OrgWorkflowResult,
  PublicWorkflowResult,
  AppResult,
  DocResult,
  CorrelationResult,
  AlgoliaDocHit,
  AlgoliaSearchApp,
  DocItem,
  CorrelationItem,
} from "./lib/searchModel";

export type { SearchDialogProps } from "./components/SearchDialog";
export { useUnifiedSearch } from "./hooks/useUnifiedSearch";

// Official App Store / Google Play badges — use anywhere the mobile app is linked.
export { AppStoreBadges } from "./themed/AppStoreBadges";
export type { AppStoreBadgesProps } from "./components/AppStoreBadges";

// Notification settings (device push, critical pager, agent requests, general
// alerts) + on-call duty menu — usable anywhere in the platform.
import type { PagerNotificationSettingsProps } from "./components/notifications/PagerNotificationSettings";
export { NotificationSettings } from "./themed/NotificationSettings";
export type { PagerNotificationSettingsProps as NotificationSettingsProps } from "./components/notifications/PagerNotificationSettings";

// On-call scheduling — the schedule manager rendered inside NotificationSettings.
export { OnCallScheduleManager } from "./themed/OnCallScheduleManager";
export { computeDefaultPolicy } from "./components/users/OnCallScheduleManager";
export type {
  OnCallUser,
  AssignmentConfig,
  UserSchedule,
  EscalationLevel,
} from "./components/users/OnCallScheduleManager";

// Notification services powering the surfaces above.
export {
  getPagerSettings,
  savePagerSettings,
  requestNotificationPermissions,
  testPagerCall,
  dispatchCriticalPage,
  dispatchAgentRequestNotification,
  dispatchGeneralNotification,
} from "./services/pagerNotificationService";
export type {
  PagerSettings,
  PagerIncident,
  NotificationType,
} from "./services/pagerNotificationService";
export {
  fetchNotificationDevices,
  saveNotificationDevice,
  resolveDevicePreferences,
  isOrgAllowedForDeviceType,
  getSelectedOrgIdsForDeviceType,
  buildUpdatedOrgPreferences,
  getLocalDeviceId,
  getLocalDeviceName,
  getLocalDevicePlatform,
} from "./services/notificationDevices";
export type {
  NotificationDevice,
  DevicePreferences,
  DeviceNotificationCategory,
} from "./services/notificationDevices";

// OAuth 2.1 authorization consent surface for MCPs and integrations
import type { OAuthAuthorizeViewProps, OAuthScopeDetail, OrganizationLike, UserInfoLike } from "./components/oauth/OAuthAuthorizeView";
import type { OAuthConnectionsSettingsProps, OAuthConnectionItem, McpSetupModalProps } from "./components/oauth/OAuthConnectionsSettings";
export { OAuthAuthorizeView } from "./themed/OAuthAuthorizeView";
export { OAuthConnectionsSettings } from "./themed/OAuthConnectionsSettings";
export { McpSetupModal } from "./themed/McpSetupModal";
export type {
  OAuthAuthorizeViewProps,
  OAuthScopeDetail,
  OrganizationLike,
  UserInfoLike,
  OAuthConnectionsSettingsProps,
  OAuthConnectionItem,
  McpSetupModalProps,
};

// Cross-domain authentication handoff between Shuffle Security and Shuffle Core
export {
  navigateToShuffleCore,
  navigateToShuffleSecurity,
  directNavigate,
  hasActiveSession,
  isShuffleCoreUrl,
  isShuffleSecurityUrl,
  resolveShuffleCoreTargetUrl,
  resolveShuffleSecurityTargetUrl,
  UK_SHUFFLE_SECURITY_BASE,
  UK_SHUFFLE_CORE_BASE,
  UK_AUTH_HANDOFF_ENDPOINT,
  UK_AUTH_EXCHANGE_ENDPOINT,
  UK_SHUFFLE_SECURITY_AUTH_HANDOFF_ENDPOINT,
  UK_SHUFFLE_SECURITY_AUTH_EXCHANGE_ENDPOINT,
  UK_SHUFFLE_CORE_AUTH_HANDOFF_ENDPOINT,
  UK_SHUFFLE_CORE_AUTH_EXCHANGE_ENDPOINT,
} from "./lib/authHandoff";
export type { HandoffOptions } from "./lib/authHandoff";

// Host monitor control and deployment — shared between Shuffle Security and Shuffle Automation
import type { MonitorHostTableProps } from "./views/monitors/MonitorHostTable";
export { MonitorHostTable } from "./themed/MonitorHostTable";
export type { MonitorHostTableProps } from "./views/monitors/MonitorHostTable";
export {
  MonitorHostTable as HostMonitor,
  MonitorHostTable as LocationHostMonitors,
} from "./themed/MonitorHostTable";
export type HostMonitorProps = MonitorHostTableProps;
export type LocationHostMonitorsProps = MonitorHostTableProps;

import type { AddHostDialogProps, MonitoringGroupLike } from "./views/monitors/AddHostDialog";
export { AddHostDialog } from "./themed/AddHostDialog";
export type { AddHostDialogProps, MonitoringGroupLike };

// Workflow run debugger — shared between Shuffle Security and Shuffle Automation
import type { WorkflowRunDebuggerProps } from "./views/WorkflowRunDebugger";
export { WorkflowRunDebugger } from "./themed/WorkflowRunDebugger";
export type { WorkflowRunDebuggerProps };

// Date & Time pickers — shared zero-dependency date pickers replacing @mui/x-date-pickers
export {
  DateTimePicker,
  DatePicker,
  TimePicker,
  DateRangePicker,
  LocalizationProvider,
  AdapterDayjs,
} from "./components/DateTimePicker";
export type {
  DateTimePickerProps,
  DateTimePickerMode,
  DateTimePreset,
  DateRangePickerProps,
} from "./components/DateTimePicker";

export { useUsecases } from "./hooks/useUsecases";
export {
  type Usecase,
  ACTIVE_USECASE_IDS,
  findWorkflowsForUsecase,
  categoryLabel,
  slugify,
} from "./config/usecases";

// Tools, Apps, and Search Drawers — canonical location in Shuffle-Core
import type { ShuffleMCPHandle } from "./views/ShuffleMCP";
export { ShuffleMCP } from "./themed/ShuffleMCP";
export type { ShuffleMCPHandle };

import type { AppSearchDrawerProps } from "./views/AppSearchDrawer";
export { AppSearchDrawer } from "./themed/AppSearchDrawer";
export type { AppSearchDrawerProps };

import { type AppDetailDrawerProps, checkAppNameMatch } from "./views/AppDetailDrawer";
export { AppDetailDrawer } from "./themed/AppDetailDrawer";
export { checkAppNameMatch };
export type { AppDetailDrawerProps };

import type { AppDetailContentProps, AppInfo } from "./views/AppDetailContent";
export { AppDetailContent } from "./themed/AppDetailContent";
export type { AppDetailContentProps, AppInfo };

export { AppAuthCard } from "./themed/AppAuthCard";
export * from "./components/AppAuthConfig";

import type { AppRelatedUsecasesProps } from "./components/AppRelatedUsecases";
export { AppRelatedUsecases } from "./themed/AppRelatedUsecases";
export type { AppRelatedUsecasesProps };

import type { AddAppModalProps } from "./components/AddAppModal";
export { AddAppModal } from "./themed/AddAppModal";
export type { AddAppModalProps };

import type { AppTitleHeaderProps } from "./components/AppTitleHeader";
export { AppTitleHeader } from "./themed/AppTitleHeader";
export type { AppTitleHeaderProps };

import type { AppAuthSectionProps } from "./components/AppAuthSection";
export { AppAuthSection } from "./themed/AppAuthSection";
export type { AppAuthSectionProps };

import type { TryMcpSectionProps } from "./views/TryMcpSection";
export { TryMcpSection } from "./themed/TryMcpSection";
export type { TryMcpSectionProps };

import type { AppMcpChatProps } from "./views/AppMcpChat";
export { AppMcpChat } from "./themed/AppMcpChat";
export type { AppMcpChatProps };

import type { SingulActionsPreviewProps } from "./components/SingulActionsPreview";
export { SingulActionsPreview } from "./themed/SingulActionsPreview";
export type { SingulActionsPreviewProps };

import type { ApiCallViewerProps } from "./components/ApiCallViewer";
export { ApiCallViewer } from "./themed/ApiCallViewer";
export type { ApiCallViewerProps };

import { type HighlightedFileEditorProps, type CodeBlockEditorProps, type CodeBlockLanguage, detectCodeLanguage, highlightCodeSnippet } from "./components/HighlightedFileEditor";
export { HighlightedFileEditor } from "./themed/HighlightedFileEditor";
export { HighlightedFileEditor as CodeBlockEditor } from "./themed/HighlightedFileEditor";
export { detectCodeLanguage, highlightCodeSnippet };
export type { HighlightedFileEditorProps, CodeBlockEditorProps, CodeBlockLanguage };

import type { AiAgentPromptsEditorProps } from "./components/AiAgentPromptsEditor";
export { AiAgentPromptsEditor } from "./themed/AiAgentPromptsEditor";
export type { AiAgentPromptsEditorProps };
import type { AgentPresetsProps } from "./components/AgentPresets";
export { AgentPresets } from "./themed/AgentPresets";
export { AGENT_PRESETS, type AgentPreset, type AgentPresetsProps } from "./components/AgentPresets";
export { AppDetailProvider, useAppDetail, useAppDetailOptional, type AppDetailContextType } from "./AppDetailContext";
import type { LocalLLMConfigProps } from "./components/LocalLLMConfig";
export { LocalLLMConfig } from "./themed/LocalLLMConfig";
export type { LocalLLMConfigProps };
export { SegmentedControl, type SegmentedControlProps } from "./components/SegmentedControl";
export { UsageBar, type UsageBarProps } from "./components/UsageBar";
export { AppFallbackIcon, type AppFallbackIconProps } from "./components/AppFallbackIcon";
export {
  OAUTH_VENDOR_REGISTRY,
  findOAuthVendorSpec,
  getOAuthVendorLogo,
  evaluateOAuthVendorIdentity,
  getVerificationStatusMeta,
  type OAuthVendorSpec,
  type OAuthVendorEvaluation,
  type OAuthRawSource,
  type OAuthVerificationStatus,
} from "./components/oauth/oauthVendors";
export { AuthStatusChip } from "./components/AuthStatusChip";
export { type McpPlatform, resolveBackendBaseUrl } from "./components/oauth/McpSetupModal";
export { McpSetupButtons, type McpSetupButtonsProps } from "./components/oauth/McpSetupButtons";
export { IntegrationStatus, type IntegrationStatusProps } from "./components/IntegrationStatus";
export {
  ShuffleCoreThemeProvider,
  type ShuffleColorMode,
  type ShuffleTokenStyle,
  darkTokenStyle,
  lightTokenStyle,
  ensureShuffleCoreStyles,
} from "./components/ShuffleCoreThemeProvider";

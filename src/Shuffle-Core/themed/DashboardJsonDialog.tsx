import { withTheme } from "../withTheme";
import { type DashboardJsonDialogProps, DashboardJsonDialog as DashboardJsonDialogRaw } from "../components/dashboard/CustomDashboardEditorDialog";

export const DashboardJsonDialog = /* @__PURE__ */ withTheme<DashboardJsonDialogProps>(
  DashboardJsonDialogRaw,
  "DashboardJsonDialog",
);

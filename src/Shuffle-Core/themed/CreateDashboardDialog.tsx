import { withTheme } from "../withTheme";
import { type CreateDashboardDialogProps, CreateDashboardDialog as CreateDashboardDialogRaw } from "../components/dashboard/CustomDashboardEditorDialog";

export const CreateDashboardDialog = /* @__PURE__ */ withTheme<CreateDashboardDialogProps>(
  CreateDashboardDialogRaw,
  "CreateDashboardDialog",
);

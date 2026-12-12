import { withTheme } from "../withTheme";
import { type WidgetEditorDialogProps, WidgetEditorDialog as WidgetEditorDialogRaw } from "../components/dashboard/CustomDashboardEditorDialog";

export const WidgetEditorDialog = /* @__PURE__ */ withTheme<WidgetEditorDialogProps>(
  WidgetEditorDialogRaw,
  "WidgetEditorDialog",
);

import { withTheme } from "../withTheme";
import ExportReportDialogRaw, { type ExportReportDialogProps } from "../components/dashboard/ExportReportDialog";

export const ExportReportDialog = /* @__PURE__ */ withTheme<ExportReportDialogProps>(
  ExportReportDialogRaw as any,
  "ExportReportDialog",
);

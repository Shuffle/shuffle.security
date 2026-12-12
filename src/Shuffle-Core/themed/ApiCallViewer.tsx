import { withTheme } from "../withTheme";
import ApiCallViewerRaw, { type ApiCallViewerProps } from "../components/ApiCallViewer";

export const ApiCallViewer = /* @__PURE__ */ withTheme<ApiCallViewerProps>(ApiCallViewerRaw as any, "ApiCallViewer");

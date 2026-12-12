import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import ApiCallViewerRaw from "@/Shuffle-Core/components/ApiCallViewer";

export const ApiCallViewer = /* @__PURE__ */ withMcpTheme(ApiCallViewerRaw as React.ComponentType<any>, 'ApiCallViewer');

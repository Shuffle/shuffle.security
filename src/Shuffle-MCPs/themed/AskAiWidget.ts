import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AskAiWidgetRaw from "@/Shuffle-MCPs/components/AskAiWidget";

export const AskAiWidget = /* @__PURE__ */ withMcpTheme(AskAiWidgetRaw as React.ComponentType<any>, 'AskAiWidget');

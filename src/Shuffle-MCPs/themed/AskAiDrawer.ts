import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AskAiDrawerRaw from "@/Shuffle-MCPs/components/AskAiDrawer";

export const AskAiDrawer = /* @__PURE__ */ withMcpTheme(AskAiDrawerRaw as React.ComponentType<any>, 'AskAiDrawer');

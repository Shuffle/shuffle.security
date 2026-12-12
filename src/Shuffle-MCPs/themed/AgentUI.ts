import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AgentUIRaw from "@/Shuffle-MCPs/components/AgentUI";

export const AgentUI = /* @__PURE__ */ withMcpTheme(AgentUIRaw as React.ComponentType<any>, 'AgentUI');

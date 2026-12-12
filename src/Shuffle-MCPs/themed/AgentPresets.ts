import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AgentPresetsRaw from "@/Shuffle-Core/components/AgentPresets";

export const AgentPresets = /* @__PURE__ */ withMcpTheme(AgentPresetsRaw as React.ComponentType<any>, 'AgentPresets');

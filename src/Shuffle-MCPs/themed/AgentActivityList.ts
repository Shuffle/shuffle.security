import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AgentActivityListRaw from "@/Shuffle-MCPs/components/AgentActivityList";

export const AgentActivityList = /* @__PURE__ */ withMcpTheme(AgentActivityListRaw as React.ComponentType<any>, 'AgentActivityList');

import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AgentsViewRaw from "@/Shuffle-MCPs/views/AgentsView";

export const AgentsView = /* @__PURE__ */ withMcpTheme(AgentsViewRaw as React.ComponentType<any>, 'AgentsView');

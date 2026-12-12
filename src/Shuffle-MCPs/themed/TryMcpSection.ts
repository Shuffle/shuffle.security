import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import TryMcpSectionRaw from "@/Shuffle-Core/views/TryMcpSection";

export const TryMcpSection = /* @__PURE__ */ withMcpTheme(TryMcpSectionRaw as React.ComponentType<any>, 'TryMcpSection');

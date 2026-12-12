import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AppTitleHeaderRaw from "@/Shuffle-Core/components/AppTitleHeader";

export const AppTitleHeader = /* @__PURE__ */ withMcpTheme(AppTitleHeaderRaw as React.ComponentType<any>, 'AppTitleHeader');

import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AppAuthSectionRaw from "@/Shuffle-Core/components/AppAuthSection";

export const AppAuthSection = /* @__PURE__ */ withMcpTheme(AppAuthSectionRaw as React.ComponentType<any>, 'AppAuthSection');

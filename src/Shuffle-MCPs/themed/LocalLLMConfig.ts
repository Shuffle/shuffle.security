import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import LocalLLMConfigRaw from "@/Shuffle-Core/components/LocalLLMConfig";

export const LocalLLMConfig = /* @__PURE__ */ withMcpTheme(LocalLLMConfigRaw as React.ComponentType<any>, 'LocalLLMConfig');

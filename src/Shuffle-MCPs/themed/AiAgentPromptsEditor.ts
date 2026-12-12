import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import AiAgentPromptsEditorRaw from "@/Shuffle-Core/components/AiAgentPromptsEditor";

export const AiAgentPromptsEditor = /* @__PURE__ */ withMcpTheme(AiAgentPromptsEditorRaw as React.ComponentType<any>, 'AiAgentPromptsEditor');

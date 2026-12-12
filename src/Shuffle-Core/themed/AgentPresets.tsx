import { withTheme } from "../withTheme";
import AgentPresetsRaw, { type AgentPresetsProps } from "../components/AgentPresets";

export const AgentPresets = /* @__PURE__ */ withTheme<AgentPresetsProps>(AgentPresetsRaw as any, "AgentPresets");

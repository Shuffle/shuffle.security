import { withTheme } from "../withTheme";
import LocalLLMConfigRaw, { type LocalLLMConfigProps } from "../components/LocalLLMConfig";

export const LocalLLMConfig = /* @__PURE__ */ withTheme<LocalLLMConfigProps>(LocalLLMConfigRaw as any, "LocalLLMConfig");

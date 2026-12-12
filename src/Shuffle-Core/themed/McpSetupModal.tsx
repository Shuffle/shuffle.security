import { withTheme } from "../withTheme";
import { type McpSetupModalProps, McpSetupModal as McpSetupModalRaw } from "../components/oauth/OAuthConnectionsSettings";

export const McpSetupModal = /* @__PURE__ */ withTheme<McpSetupModalProps>(
  McpSetupModalRaw,
  "McpSetupModal",
);

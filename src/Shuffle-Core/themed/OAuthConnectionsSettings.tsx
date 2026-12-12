import { withTheme } from "../withTheme";
import { type OAuthConnectionsSettingsProps, OAuthConnectionsSettings as OAuthConnectionsSettingsRaw } from "../components/oauth/OAuthConnectionsSettings";

export const OAuthConnectionsSettings = /* @__PURE__ */ withTheme<OAuthConnectionsSettingsProps>(
  OAuthConnectionsSettingsRaw,
  "OAuthConnectionsSettings",
);

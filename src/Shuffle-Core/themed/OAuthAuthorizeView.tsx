import { withTheme } from "../withTheme";
import { type OAuthAuthorizeViewProps, OAuthAuthorizeView as OAuthAuthorizeViewRaw } from "../components/oauth/OAuthAuthorizeView";

export const OAuthAuthorizeView = /* @__PURE__ */ withTheme<OAuthAuthorizeViewProps>(
  OAuthAuthorizeViewRaw,
  "OAuthAuthorizeView",
);

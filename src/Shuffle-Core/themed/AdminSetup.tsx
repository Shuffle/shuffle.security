import { withTheme } from "../withTheme";
import AdminSetupRaw, { type AdminSetupProps } from "../views/AdminSetup";

export const AdminSetup = /* @__PURE__ */ withTheme<AdminSetupProps>(
  AdminSetupRaw,
  "AdminSetup",
);

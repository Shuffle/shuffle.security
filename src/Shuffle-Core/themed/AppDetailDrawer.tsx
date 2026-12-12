import { withTheme } from "../withTheme";
import AppDetailDrawerRaw, { type AppDetailDrawerProps } from "../views/AppDetailDrawer";

export const AppDetailDrawer = /* @__PURE__ */ withTheme<AppDetailDrawerProps>(AppDetailDrawerRaw as any, "AppDetailDrawer");

import { withTheme } from "../withTheme";
import AppMcpChatRaw, { type AppMcpChatProps } from "../views/AppMcpChat";

export const AppMcpChat = /* @__PURE__ */ withTheme<AppMcpChatProps>(AppMcpChatRaw as any, "AppMcpChat");

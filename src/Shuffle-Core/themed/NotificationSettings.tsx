import { withTheme } from "../withTheme";
import { type PagerNotificationSettingsProps, PagerNotificationSettings as PagerNotificationSettingsRaw } from "../components/notifications/PagerNotificationSettings";

export const NotificationSettings = /* @__PURE__ */ withTheme<PagerNotificationSettingsProps>(
  PagerNotificationSettingsRaw,
  "NotificationSettings",
);

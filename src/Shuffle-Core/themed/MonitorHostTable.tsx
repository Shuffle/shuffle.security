import { withTheme } from "../withTheme";
import { type MonitorHostTableProps, MonitorHostTable as MonitorHostTableRaw } from "../views/monitors/MonitorHostTable";

export const MonitorHostTable = /* @__PURE__ */ withTheme<MonitorHostTableProps>(
  MonitorHostTableRaw,
  "MonitorHostTable",
);

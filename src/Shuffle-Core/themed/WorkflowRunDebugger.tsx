import { withTheme } from "../withTheme";
import { type WorkflowRunDebuggerProps, WorkflowRunDebugger as WorkflowRunDebuggerRaw } from "../views/WorkflowRunDebugger";

export const WorkflowRunDebugger = /* @__PURE__ */ withTheme<WorkflowRunDebuggerProps>(
  WorkflowRunDebuggerRaw,
  "WorkflowRunDebugger",
);

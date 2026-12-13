import { getShuffleCoreUrl, getShuffleCoreWorkflowUrl } from "../api";
import { slugify } from "../config/usecases";
import type { SearchResult } from "./searchModel";

/** Security discovery destinations; workflow links continue to open in Automation. */
export interface SearchLinkOptions {
  /** Host check for a path owned by another product that also exists on the host site; such links stay local. */
  isLocalPath?: (path: string) => boolean;
}

/** True when a page result leaves the current product. A path the host also serves always stays local. */
export function isExternalNavResult(
  result: Extract<SearchResult, { type: "nav" }>,
  currentPlatform: "automation" | "security",
  { isLocalPath }: SearchLinkOptions = {},
): boolean {
  if (result.platform === "both" || result.platform === currentPlatform)
    return false;
  return !isLocalPath?.(result.path);
}

export function searchResultPresentation(
  result: SearchResult,
  options: SearchLinkOptions = {},
) {
  switch (result.type) {
    case "nav":
      return {
        label: result.label,
        kind: "Page",
        href: isExternalNavResult(result, "security", options)
          ? getShuffleCoreUrl(result.path)
          : result.path,
        description: "",
      };
    case "app":
      return {
        label: (result.app.name ?? "").replace(/_/g, " "),
        kind: "Integration",
        href: `/apps/${encodeURIComponent(result.app.objectID)}`,
        // App documentation is long and clutters result lists; it is read in the app sidebar instead.
        description: "",
      };
    case "usecase":
      return {
        label: result.usecase.label,
        kind: "Usecase",
        href: `/usecases/${slugify(result.usecase.label)}`,
        description: result.usecase.description ?? "",
      };
    case "org_workflow":
    case "public_workflow":
      return {
        label: (result.workflow.name ?? "").replace(/_/g, " "),
        kind:
          result.type === "org_workflow"
            ? "Organization workflow"
            : "Community workflow",
        href: getShuffleCoreWorkflowUrl(result.workflow.id),
        description: result.workflow.description ?? "",
      };
    case "doc":
      return {
        label: (result.doc.label ?? "").replace(/_/g, " "),
        kind: result.doc.path?.startsWith("/articles/")
          ? "Article"
          : result.doc.path?.startsWith("/legal/")
            ? "Legal"
            : "Documentation",
        href: result.doc.path ?? `/docs/${result.doc.slug}`,
        description: result.doc.snippet ?? "",
      };
    case "correlation": {
      const ref = result.correlation.ref.find((value) =>
        value.includes("shuffle-security_incidents"),
      );
      const key = ref
        ? ref.includes("|")
          ? ref.split("|").pop()
          : ref.split("/").pop()
        : result.correlation.key;
      return {
        label: result.correlation.key,
        kind: "Incident correlation",
        href: key ? `/incidents/${key}` : "/incidents",
        description: `${result.correlation.amount || result.correlation.ref.length} incident references`,
      };
    }
    case "see_all":
      return null;
  }
}

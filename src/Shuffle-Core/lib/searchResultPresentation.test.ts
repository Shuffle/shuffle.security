import { describe, expect, it, vi } from "vitest";
import { previewSearchResults, type SearchResult } from "./searchModel";
import { searchResultPresentation } from "./searchResultPresentation";
vi.mock("../api", () => ({
  getShuffleCoreUrl: (path: string) => `https://shuffler.io${path}`,
  getShuffleCoreWorkflowUrl: (id: string) =>
    `https://shuffler.io/workflows/${id}`,
}));
describe("Shared result presentation", () => {
  it("limits only the popup preview and leaves discovery matches intact", () => {
    const results: SearchResult[] = Array.from({ length: 8 }, (_, index) => ({
      type: "doc",
      doc: { name: `${index}`, slug: `${index}`, label: `${index}` },
    }));
    expect(previewSearchResults(results)).toHaveLength(5);
    expect(results).toHaveLength(8);
  });
  it("keeps a page link local when the host also serves that path", () => {
    const apps: SearchResult = {
      type: "nav",
      label: "Apps",
      path: "/apps",
      icon: null,
      group: "Automation",
      platform: "automation",
    };
    const workflows: SearchResult = { ...apps, label: "Workflows", path: "/workflows" };
    const isLocalPath = (path: string) => path === "/apps";
    expect(searchResultPresentation(apps, { isLocalPath })?.href).toBe("/apps");
    expect(searchResultPresentation(workflows, { isLocalPath })?.href).toBe(
      "https://shuffler.io/workflows",
    );
    expect(searchResultPresentation(apps)?.href).toBe("https://shuffler.io/apps");
  });
  it("uses canonical integration IDs and the referenced incident key for destinations", () => {
    expect(
      searchResultPresentation({
        type: "app",
        app: { objectID: "canonical-id", name: "Display name" },
      })?.href,
    ).toBe("/apps/canonical-id");
    expect(
      searchResultPresentation({
        type: "app",
        app: { objectID: "id", name: "Microsoft_Teams_API", description: "Long documentation" },
      }),
    ).toMatchObject({ label: "Microsoft Teams API", description: "" });
    expect(
      searchResultPresentation({
        type: "correlation",
        correlation: {
          key: "observable",
          amount: 1,
          ref: ["shuffle-security_incidents|actual-incident-id"],
        },
      })?.href,
    ).toBe("/incidents/actual-incident-id");
  });
  it("preserves article URLs and directs community workflows to Automation", () => {
    expect(
      searchResultPresentation({
        type: "doc",
        doc: {
          name: "article",
          slug: "article",
          label: "Article",
          path: "/articles/article#section",
        },
      })?.href,
    ).toBe("/articles/article#section");
    expect(
      searchResultPresentation({
        type: "public_workflow",
        workflow: { id: "flow-id", name: "Flow" },
      })?.href,
    ).toBe("https://shuffler.io/workflows/flow-id");
  });
});

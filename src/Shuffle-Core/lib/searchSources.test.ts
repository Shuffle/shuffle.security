// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  searchAlgoliaSources,
  searchCorrelationSources,
} from "./searchSources";
const mocks = vi.hoisted(() => ({ search: vi.fn() }));
vi.mock("algoliasearch", () => ({
  algoliasearch: () => ({ searchSingleIndex: mocks.search }),
}));
vi.mock("../api", () => ({
  getApiUrl: (path: string) => path,
  getAuthHeader: () => ({ "Org-Id": "tenant-a" }),
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  mocks.search.mockReset();
});

describe("Shared search sources", () => {
  it("searches all three Algolia indices and preserves canonical app IDs and article destinations", async () => {
    mocks.search.mockImplementation(async ({ indexName }) => ({
      hits:
        indexName === "appsearch"
          ? [{ objectID: "canonical-id", name: "Email" }]
          : indexName === "documentation"
            ? [
                {
                  objectID: "1",
                  filename: "email.md",
                  title: "Email guide",
                  urlpath: "/articles/email",
                  data: "Email setup",
                },
              ]
            : [{ objectID: "flow-id", name: "email_response" }],
    }));
    const data = await searchAlgoliaSources(" email ");
    expect(
      mocks.search.mock.calls.map(([request]) => request.indexName),
    ).toEqual(["appsearch", "documentation", "workflows"]);
    expect(
      mocks.search.mock.calls.every(
        ([request]) => request.searchParams.query === "email",
      ),
    ).toBe(true);
    expect(data.appResults[0]?.objectID).toBe("canonical-id");
    expect(data.docResults[0]?.path).toBe("/articles/email");
    expect(data.publicWorkflowResults[0]?.id).toBe("flow-id");
  });
  it("retains successful sources when an index fails instead of pretending the search is empty", async () => {
    mocks.search.mockImplementation(async ({ indexName }) => {
      if (indexName === "documentation") throw new Error("Offline");
      return { hits: [{ objectID: "app", name: "Email" }] };
    });
    const data = await searchAlgoliaSources("email");
    expect(data.appResults).toHaveLength(1);
    expect(data.errors).toEqual(["docs"]);
  });
  it("scopes incident correlations to the existing category and filters noise and unrelated references", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                key: "email",
                amount: 1,
                ref: ["shuffle-security_incidents|incident-a"],
              },
              { key: "high", ref: ["shuffle-security_incidents|incident-b"] },
              { key: "email", ref: ["other-category|item"] },
            ],
          }),
        ),
    );
    vi.stubGlobal("fetch", fetcher);
    const signal = new AbortController().signal;
    expect(await searchCorrelationSources(" email ", signal)).toEqual([
      {
        key: "email",
        amount: 1,
        ref: ["shuffle-security_incidents|incident-a"],
      },
    ]);
    expect(fetcher).toHaveBeenCalledWith(
      "/api/v2/correlations",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        signal,
        headers: { "Content-Type": "application/json", "Org-Id": "tenant-a" },
        body: JSON.stringify({
          type: "datastore",
          key: "email",
          category: "shuffle-security_incidents",
        }),
      }),
    );
  });
  it("does not request empty searches or one-character correlations", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await searchAlgoliaSources(" ");
    await searchCorrelationSources("a");
    expect(mocks.search).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });
});

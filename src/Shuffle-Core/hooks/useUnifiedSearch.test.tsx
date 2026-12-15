// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUnifiedSearch } from "./useUnifiedSearch";
const sources = vi.hoisted(() => ({
  algolia: vi.fn(),
  correlations: vi.fn(),
  headers: vi.fn(() => ({ "Org-Id": "a" })),
}));
vi.mock("../lib/searchSources", () => ({
  searchAlgoliaSources: sources.algolia,
  searchCorrelationSources: sources.correlations,
}));
vi.mock("../api", () => ({
  getApiUrl: (path: string) => path,
  getAuthHeader: sources.headers,
}));
vi.mock("./useWorkflows", () => ({
  useWorkflows: () => ({
    data: Array.from({ length: 8 }, (_, index) => ({
      id: `private-flow-${index}`,
      name: "Email response",
      description: "",
    })),
  }),
}));
vi.mock("./useUsecases", () => ({
  useUsecases: () => ({
    usecases: [
      {
        id: "email_case_management_1",
        label: "Email reports",
        description: "",
        source: "email",
        target: "case_management",
        animated: true,
        tags: [],
      },
      {
        id: "email_hidden_1",
        label: "Email draft usecase",
        description: "",
        source: "email",
        target: "case_management",
        tags: [],
      },
    ],
  }),
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
const answers: ReturnType<typeof useUnifiedSearch>[] = [];
function Consumer({ query, isAuthenticated = true }: { query: string; isAuthenticated?: boolean }) {
  answers.push(useUnifiedSearch(query, { isAuthenticated }));
  return null;
}
async function render(query: string, count = 1, isAuthenticated = true) {
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        {Array.from({ length: count }, (_, index) => (
          <Consumer key={index} query={query} isAuthenticated={isAuthenticated} />
        ))}
      </QueryClientProvider>,
    ),
  );
}
afterEach(async () => {
  await act(async () => root?.unmount());
  client?.clear();
  container?.remove();
  vi.useRealTimers();
  vi.clearAllMocks();
  answers.length = 0;
});
async function setup() {
  vi.useFakeTimers();
  sources.algolia.mockResolvedValue({
    appResults: [{ objectID: "mail-app", name: "Email integration" }],
    docResults: [
      {
        name: "email",
        slug: "email",
        label: "Email documentation",
        path: "/docs/email",
      },
    ],
    publicWorkflowResults: [{ id: "public-flow", name: "Email community" }],
    errors: [],
  });
  sources.correlations.mockResolvedValue([
    { key: "email", amount: 1, ref: ["shuffle-security_incidents|item"] },
  ]);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  container = document.createElement("div");
  root = createRoot(container);
}
async function settle() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(350);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1);
  });
}
describe("Unified discovery pipeline", () => {
  it("skips private incident search and its loading/error state when signed out", async () => {
    await setup();
    sources.correlations.mockRejectedValue(new Error("Incident search could not be loaded"));
    await render("email", 1, false);
    expect(answers.at(-1)?.correlationsLoading).toBe(false);
    await settle();
    expect(sources.algolia).toHaveBeenCalledTimes(1);
    expect(sources.correlations).not.toHaveBeenCalled();
    expect(answers.at(-1)?.searchError).toBe(false);
    expect(answers.at(-1)?.correlationResults).toEqual([]);
    expect(answers.at(-1)?.matchedOrgWorkflows).toEqual([]);
    expect(answers.at(-1)?.matchedUsecases).toHaveLength(1);
  });
  it("hides cached private incident results after signing out", async () => {
    await setup();
    await render("email");
    await settle();
    expect(answers.at(-1)?.correlationResults).toHaveLength(1);
    await render("email", 1, false);
    expect(answers.at(-1)?.correlationResults).toEqual([]);
    expect(answers.at(-1)?.matchedOrgWorkflows).toEqual([]);
    expect(answers.at(-1)?.correlationsLoading).toBe(false);
  });
  it("does not read browser authentication or start searches during server rendering", async () => {
    await setup();
    renderToString(
      <QueryClientProvider client={client}>
        <Consumer query="email" />
      </QueryClientProvider>,
    );
    expect(sources.headers).not.toHaveBeenCalled();
    expect(sources.algolia).not.toHaveBeenCalled();
    expect(sources.correlations).not.toHaveBeenCalled();
  });
  it("provides identical multi-type results to two consumers and shares their requests", async () => {
    await setup();
    await render("email", 2);
    await settle();
    const last = answers.at(-1)!;
    expect(last.results.map((result) => result.type)).toEqual(
      expect.arrayContaining([
        "nav",
        "org_workflow",
        "usecase",
        "public_workflow",
        "app",
        "doc",
        "correlation",
      ]),
    );
    expect(last.matchedOrgWorkflows).toHaveLength(8);
    expect(answers.at(-2)?.results).toEqual(last.results);
    expect(sources.algolia).toHaveBeenCalledTimes(1);
    expect(sources.correlations).toHaveBeenCalledTimes(1);
    await render("", 2);
    await render("email", 2);
    await settle();
    expect(sources.algolia).toHaveBeenCalledTimes(1);
    expect(sources.correlations).toHaveBeenCalledTimes(1);
  });
  it("does not show an older query’s network results while a newer query is pending", async () => {
    await setup();
    await render("email");
    await settle();
    sources.algolia.mockReturnValue(new Promise(() => {}));
    sources.correlations.mockReturnValue(new Promise(() => {}));
    await render("different");
    expect(answers.at(-1)?.appResults).toEqual([]);
    expect(answers.at(-1)?.correlationResults).toEqual([]);
    await settle();
    expect(answers.at(-1)?.appResults).toEqual([]);
    expect(answers.at(-1)?.algoliaLoading).toBe(true);
  });
  it("finds only the usecases the Usecases page lists and places them ahead of apps", async () => {
    await setup();
    await render("email");
    await settle();
    const last = answers.at(-1)!;
    expect(last.matchedUsecases.map((result) => result.usecase.id)).toEqual([
      "email_case_management_1",
    ]);
    const types = last.results.map((result) => result.type);
    expect(types.filter((type) => type !== "nav")[0]).toBe("usecase");
    expect(types.indexOf("app")).toBeGreaterThan(types.lastIndexOf("usecase"));
  });
  it("places documentation ahead of apps, workflows and other content", async () => {
    await setup();
    await render("email");
    await settle();
    const types = answers.at(-1)!.results.map(result => result.type);
    expect(types.indexOf("doc")).toBeGreaterThan(types.lastIndexOf("usecase"));
    expect(types.indexOf("doc")).toBeLessThan(types.indexOf("app"));
    expect(types.indexOf("doc")).toBeLessThan(types.indexOf("org_workflow"));
    expect(types.indexOf("doc")).toBeLessThan(types.indexOf("public_workflow"));
    expect(types.indexOf("doc")).toBeLessThan(types.indexOf("correlation"));
  });
  it("places apps ahead of organization and community workflows", async () => {
    await setup();
    await render("email");
    await settle();
    const types = answers.at(-1)!.results.map(result => result.type);
    expect(types.indexOf("org_workflow")).toBeGreaterThan(types.lastIndexOf("app"));
    expect(types.indexOf("public_workflow")).toBeGreaterThan(types.lastIndexOf("app"));
  });
  it("places a matching page ahead of apps and workflows that mention the same word", async () => {
    await setup();
    sources.algolia.mockResolvedValue({
      appResults: [{ objectID: "incident-app", name: "Incidents app" }],
      docResults: [],
      publicWorkflowResults: [{ id: "w", name: "Incidents workflow" }],
      errors: [],
    });
    await render("incidents");
    await settle();
    const results = answers.at(-1)!.results;
    expect(results[0]).toMatchObject({ type: "nav", label: "Incidents" });
    const types = results.map(result => result.type);
    expect(types.indexOf("app")).toBeGreaterThan(types.lastIndexOf("nav"));
    expect(types.indexOf("public_workflow")).toBeGreaterThan(types.lastIndexOf("nav"));
  });
});

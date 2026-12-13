import { algoliasearch } from "algoliasearch";
import { getApiUrl, getAuthHeader } from "../api";
import {
  algoliaDocToItem,
  NOISE_KEYS,
  type AlgoliaSearchApp,
  type AlgoliaDocHit,
  type DocItem,
  type CorrelationItem,
} from "./searchModel";

const algoliaClient = algoliasearch(
  "JNSS5CFDZZ",
  "33e4e3564f4f060e96e0531957bed552",
);

export async function searchAlgoliaSources(searchQuery: string) {
  const q = searchQuery.trim();
  let appResults: AlgoliaSearchApp[] = [];
  let docResults: DocItem[] = [];
  let publicWorkflowResults: {
    id: string;
    name: string;
    description?: string;
  }[] = [];
  const errors: string[] = [];
  if (!q) return { appResults, docResults, publicWorkflowResults, errors };
  const [appsSettled, docsSettled, workflowsSettled] = await Promise.allSettled(
    [
      algoliaClient.searchSingleIndex({
        indexName: "appsearch",
        searchParams: { query: q, hitsPerPage: 30 },
      }),
      algoliaClient.searchSingleIndex({
        indexName: "documentation",
        searchParams: {
          query: q,
          hitsPerPage: 30,
          attributesToRetrieve: ["title", "filename", "data", "urlpath"],
          attributesToHighlight: ["data"],
          highlightPreTag: "",
          highlightPostTag: "",
        },
      }),
      algoliaClient.searchSingleIndex({
        indexName: "workflows",
        searchParams: { query: q, hitsPerPage: 30 },
      }),
    ],
  );

  // 1. Process Apps
  if (appsSettled.status === "fulfilled") {
    appResults = (appsSettled.value.hits as AlgoliaSearchApp[]) || [];
  } else {
    errors.push("apps");
  }

  // 2. Process Docs
  if (docsSettled.status === "fulfilled") {
    const seenDocs = new Set<string>();
    const docs = ((docsSettled.value.hits as unknown as AlgoliaDocHit[]) || [])
      .map(algoliaDocToItem)
      .filter((doc): doc is DocItem => {
        if (!doc) return false;
        const key = doc.name.toLowerCase();
        if (seenDocs.has(key)) return false;
        seenDocs.add(key);
        return true;
      });
    docResults = docs;
  } else {
    errors.push("docs");
  }

  // 3. Process Public Workflows
  if (workflowsSettled.status === "fulfilled") {
    const hits = (workflowsSettled.value.hits as any[]) || [];
    const publicList = hits.map((hit) => {
      const rawName =
        hit.name || hit.title || hit.filename || "Community Workflow";
      const name = rawName.replace(/_/g, " ");
      return {
        id: hit.objectID,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        description: hit.description || "",
      };
    });
    publicWorkflowResults = publicList;
  } else {
    errors.push("workflows");
  }

  return { appResults, docResults, publicWorkflowResults, errors };
}

export interface SearchRequestScope {
  url: string;
  headers: Record<string, string>;
}

export async function searchCorrelationSources(
  searchQuery: string,
  signal?: AbortSignal,
  scope?: SearchRequestScope,
): Promise<CorrelationItem[]> {
  const q = searchQuery.trim();
  if (q.length < 2) return [];
  const response = await fetch(
    scope?.url ?? getApiUrl("/api/v2/correlations"),
    {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(scope?.headers ?? getAuthHeader()),
      },
      body: JSON.stringify({
        type: "datastore",
        key: q,
        category: "shuffle-security_incidents",
      }),
    },
  );
  if (!response.ok) throw new Error("Incident search could not be loaded");
  const data = await response.json();
  const rawCorrelationData = Array.isArray(data)
    ? data
    : data.correlations || data.data || [];
  const correlationData = Array.isArray(rawCorrelationData)
    ? rawCorrelationData
    : [];
  const filtered = correlationData.filter(
    (candidate: any): candidate is CorrelationItem => {
      if (!candidate || typeof candidate !== "object") return false;
      if (typeof candidate.key !== "string" || !candidate.key.trim())
        return false;
      if (!Array.isArray(candidate.ref) || candidate.ref.length === 0)
        return false;
      return (
        candidate.ref.some(
          (ref: any) =>
            typeof ref === "string" &&
            ref.includes("shuffle-security_incidents"),
        ) && !NOISE_KEYS.has(candidate.key.toLowerCase())
      );
    },
  );
  filtered.sort((a, b) => {
    const aCount = a.amount || a.ref?.length || 0;
    const bCount = b.amount || b.ref?.length || 0;
    if (aCount !== bCount) return bCount - aCount;
    return a.key.localeCompare(b.key);
  });
  return filtered;
}

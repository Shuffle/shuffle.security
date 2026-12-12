/**
 * Where stored data is read from. Every read in the app builds its address
 * here, so identical reads share one request and one cached answer.
 *
 *   list of a category   GET /api/v2/{category}?top=..&cursor=..
 *   one stored item      GET /api/v2/{category}/{key}
 *
 * Neither address carries an organization ID: the signed-in session (or the
 * Org-Id header, for another tenant) decides whose data comes back. The query
 * is the same one list_cache takes. Writes are not affected and keep their
 * own addresses.
 */
export const INCIDENTS_CATEGORY = 'shuffle-security_incidents';
export const INCIDENTS_LIST_PATH = `/api/v2/${INCIDENTS_CATEGORY}`;

// Names that are already other addresses under /api/v2. A category with one
// of these names (or no category at all) is read the older way.
const RESERVED = new Set(['datastore', 'workflows', 'correlations', 'vulns', 'apps', 'orgs', 'users']);

/** True when the category has an address of its own under /api/v2. */
export const hasCategoryPath = (category: string | null | undefined): category is string =>
  !!category && category !== 'all' && !RESERVED.has(category.toLowerCase());

/** True for a URL or path that reads the incident list. */
export const isIncidentsListPath = (pathname: string): boolean =>
  pathname.replace(/\/+$/, '').endsWith(INCIDENTS_LIST_PATH);

/** `query` is the part after the question mark, for example `top=50`. */
export const incidentsListPath = (query = ''): string =>
  query ? `${INCIDENTS_LIST_PATH}?${query}` : INCIDENTS_LIST_PATH;

/** Address that lists a category. `orgId` is only used by the older address. */
export const datastoreListPath = (orgId: string, category: string, query = ''): string => {
  if (hasCategoryPath(category)) {
    const base = `/api/v2/${encodeURIComponent(category)}`;
    return query ? `${base}?${query}` : base;
  }
  const params = [category && category !== 'all' ? `category=${encodeURIComponent(category)}` : '', query]
    .filter(Boolean)
    .join('&');
  const base = `/api/v1/orgs/${orgId}/list_cache`;
  return params ? `${base}?${params}` : base;
};

/** Address that reads one stored item, or null when it has to be read the older way. */
export const datastoreItemPath = (category: string | null | undefined, key: string): string | null =>
  hasCategoryPath(category) && key
    ? `/api/v2/${encodeURIComponent(category)}/${encodeURIComponent(key)}`
    : null;

/** The category a read address names, for matching in sample data and tests. */
export const categoryOfReadPath = (pathname: string): string | null => {
  const match = /\/api\/v2\/([^/?]+)(?:\/[^/?]+)?\/?$/.exec(pathname);
  if (!match?.[1]) return null;
  let category = match[1];
  try { category = decodeURIComponent(category); } catch { /* keep as is */ }
  return hasCategoryPath(category) ? category : null;
};

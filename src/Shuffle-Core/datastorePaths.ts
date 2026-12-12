/**
 * Where a stored-data list is read from.
 *
 * Incidents have their own address, which needs no organization ID in the
 * path: the signed-in session (or the Org-Id header, for another tenant)
 * decides whose incidents come back. It takes the same query as list_cache
 * (top, cursor). Every other category is read through list_cache.
 */
export const INCIDENTS_CATEGORY = 'shuffle-security_incidents';
export const INCIDENTS_LIST_PATH = `/api/v2/${INCIDENTS_CATEGORY}`;

/** True for a URL or path that reads the incident list. */
export const isIncidentsListPath = (pathname: string): boolean =>
  pathname.replace(/\/+$/, '').endsWith(INCIDENTS_LIST_PATH);

/** `query` is the part after the question mark, for example `top=50`. */
export const incidentsListPath = (query = ''): string =>
  query ? `${INCIDENTS_LIST_PATH}?${query}` : INCIDENTS_LIST_PATH;

export const datastoreListPath = (orgId: string, category: string, query = ''): string => {
  if (category === INCIDENTS_CATEGORY) return incidentsListPath(query);
  const base = `/api/v1/orgs/${orgId}/list_cache?category=${encodeURIComponent(category)}`;
  return query ? `${base}&${query}` : base;
};

/**
 * Where stored data is read from. Every read in the app builds its address
 * here, so identical reads share one request and one cached answer.
 *
 *   incident list        GET /api/v1/orgs/{org}/list_cache?category=shuffle-security_incidents
 *   other category list  GET /api/v2/{category}?top=..&cursor=..
 *   one stored item      GET /api/v2/{category}/{key}
 *   list with its info   GET /api/v1/orgs/{org}/list_cache?category=..
 *
 * The /api/v2 addresses carry no organization ID: the signed-in session (or
 * the Org-Id header, for another tenant) decides whose data comes back, and
 * they answer 404 when there is nothing. A list answers like list_cache did,
 * with the items in `data` and the next page in `cursor` (older backends
 * answer the incident list with a bare array, which is still accepted). One
 * item answers with its bare value. The total count and the category
 * settings are not promised by the new list, so a read that needs only those
 * (the `top=1` checks) uses list_cache (`datastoreInfoPath`). Writes keep
 * their own addresses.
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
export const incidentsListPath = (orgId: string, query = ''): string =>
  datastoreListPath(orgId, INCIDENTS_CATEGORY, query);

/** The older list address. It also returns keys, cursor, total and category settings. */
export const datastoreInfoPath = (orgId: string, category: string, query = ''): string => {
  const params = [category && category !== 'all' ? `category=${encodeURIComponent(category)}` : '', query]
    .filter(Boolean)
    .join('&');
  const base = `/api/v1/orgs/${orgId}/list_cache`;
  return params ? `${base}?${params}` : base;
};

/** Incidents use list_cache until the production category endpoint is available. */
export const listsFromCategoryPath = (category: string | null | undefined): category is string =>
  hasCategoryPath(category) && category !== INCIDENTS_CATEGORY;

/** Address that lists a category. Incidents and reserved names use the org-scoped list_cache. */
export const datastoreListPath = (orgId: string, category: string, query = ''): string => {
  if (!listsFromCategoryPath(category)) return datastoreInfoPath(orgId, category, query);
  const base = `/api/v2/${encodeURIComponent(category)}`;
  return query ? `${base}?${query}` : base;
};

/** True for a URL or path that lists a category under /api/v2 (not one item). */
export const isCategoryListPath = (url: string): boolean => {
  const pathname = (url.split('?')[0] || '').replace(/\/+$/, '');
  const match = /\/api\/v2\/([^/?]+)$/.exec(pathname);
  if (!match?.[1]) return false;
  let category = match[1];
  try { category = decodeURIComponent(category); } catch { /* keep as is */ }
  return hasCategoryPath(category);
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

interface StoredItem { key: string; value: string; category?: string; org_id?: string; [k: string]: unknown }
export interface NormalizedList {
  keys: StoredItem[];
  cursor?: string;
  total_amount?: number;
  category_config?: unknown;
}

const isStoredItem = (el: unknown): el is StoredItem => {
  if (!el || typeof el !== 'object') return false;
  const o = el as Record<string, unknown>;
  return typeof o['key'] === 'string' && 'value' in o
    && ('org_id' in o || 'edited' in o || 'created' in o || 'success' in o || 'workflow_id' in o);
};

/** The key an incident is stored under, read from the incident itself. */
export const incidentKeyOf = (value: unknown): string => {
  if (!value || typeof value !== 'object') return '';
  const v = value as Record<string, any>;
  const key = v['finding_uid'] || v['finding_info']?.uid || v['finding_info_list']?.[0]?.uid || v['uid'] || v['id'] || '';
  return typeof key === 'string' || typeof key === 'number' ? String(key) : '';
};

/**
 * Turns either list answer into the same shape: items with a key and the
 * value as text. Both addresses answer that way (`keys` on list_cache,
 * `data` on /api/v2); an older incident address answers with the bare
 * incidents, which are wrapped here.
 */
export const normalizeDatastoreList = (data: unknown, category: string, orgId?: string): NormalizedList => {
  const envelope = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, any>) : null;
  const raw: unknown[] = Array.isArray(data) ? data : (envelope?.['keys'] || envelope?.['data'] || []);
  const list = Array.isArray(raw) ? raw : [];
  const keys: StoredItem[] = [];
  for (const el of list) {
    if (isStoredItem(el)) { keys.push(el); continue; }
    if (!el || typeof el !== 'object') continue;
    const key = category === INCIDENTS_CATEGORY ? incidentKeyOf(el) : '';
    if (!key) continue;
    keys.push({ key, category, value: JSON.stringify(el), ...(orgId ? { org_id: orgId } : {}) });
  }
  return {
    keys,
    ...(envelope?.['cursor'] ? { cursor: String(envelope['cursor']) } : {}),
    ...(typeof (envelope?.['total_amount'] ?? envelope?.['total']) === 'number' ? { total_amount: envelope?.['total_amount'] ?? envelope?.['total'] } : {}),
    ...(envelope?.['category_config'] ? { category_config: envelope['category_config'] } : {}),
  };
};

/**
 * Turns the answer for one item into the older shape `{ success, key, value }`.
 * The new address answers with the bare value, and with
 * `{ success: false, reason }` when the item does not exist.
 */
export const normalizeDatastoreItem = (data: unknown, key: string, category: string, orgId?: string): any => {
  if (isStoredItem(data)) return data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const o = data as Record<string, unknown>;
    const fields = Object.keys(o);
    if (o['success'] === false && fields.every((f) => f === 'success' || f === 'reason')) return data;
  }
  if (data === null || data === undefined) return { success: false };
  return { success: true, key, category, value: JSON.stringify(data), ...(orgId ? { org_id: orgId } : {}) };
};

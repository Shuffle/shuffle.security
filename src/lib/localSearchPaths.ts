/**
 * Search destinations that other Shuffle products own by default but that also exist on this site.
 * Search links stay here for these instead of leaving for the other product.
 * A route merely existing is not enough: /workflows only shows a notice here, so it stays external.
 */
const LOCAL_SEARCH_PATHS: readonly string[] = ["/apps", "/admin?tab=datastore"];

export const isLocalSearchPath = (path: string): boolean =>
  LOCAL_SEARCH_PATHS.includes(path);

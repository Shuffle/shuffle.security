/**
 * Which sub-tenants a multi-tenant list load should request.
 * Without `onlyIds` it is every sub-tenant except the current one; with it
 * (a retry) it is only the listed ones, so tenants that already loaded are
 * neither requested again nor redrawn.
 */
export function subOrgFetchTargets<T extends { id: string }>(
  subOrgs: T[],
  currentOrgId: string | null | undefined,
  onlyIds?: Iterable<string>,
): T[] {
  const others = subOrgs.filter(o => o.id !== currentOrgId);
  if (!onlyIds) return others;
  const wanted = new Set(onlyIds);
  return others.filter(o => wanted.has(o.id));
}

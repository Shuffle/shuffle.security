/**
 * Route checks for the Agent pages. Kept in a file with no imports so hosts
 * can test a path without loading the agent context registry.
 */

/** Checks whether the given pathname is an Agent-specific route that must disable Ask AI */
export const isAgentRoute = (pathname: string): boolean => {
  const norm = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return norm === '/agents' || norm === '/agent' || norm.startsWith('/agents/') || norm.startsWith('/agent/');
};

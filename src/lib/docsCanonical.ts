/** Only the legacy getting-started alias changes; other document names stay intact. */
export function canonicalDocSlug(slug: string): string {
  return slug === 'getting_started' ? 'getting-started' : slug;
}

/** Preserve old getting-started links without keeping a second article URL. */
export function gettingStartedRedirect(location: {
  pathname: string;
  searchStr: string;
  hash: string;
}): string | null {
  if (location.pathname.replace(/\/$/, '') !== '/docs/getting_started') return null;
  return `/docs/${canonicalDocSlug('getting_started')}${location.searchStr}${location.hash ? `#${location.hash}` : ''}`;
}
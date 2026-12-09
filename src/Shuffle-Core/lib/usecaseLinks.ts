import { getShuffleSecurityUrl, resolveProductLink } from './shuffleUrls';

/** Usecase destinations belong to a product, not necessarily to the host router. */
export function getUsecaseHref(href: string): string {
  let path = href;
  if (/^https?:\/\//i.test(href)) {
    const url = new URL(href);
    if (url.hostname !== 'shuffler.io' && !url.hostname.endsWith('.shuffler.io') &&
        url.hostname !== 'shuffle.security' && !url.hostname.endsWith('.shuffle.security')) return href;
    path = `${url.pathname}${url.search}${url.hash}`;
  }
  path = path.replace(/^\/incident(?=\/|\?|#|$)/, '/incidents');
  if (/^\/(incidents(?:-simple)?|alerts|cases|monitors|vulnerabilities|detection|assets|tickets)(?=\/|\?|#|$)/.test(path)) {
    return getShuffleSecurityUrl(path);
  }
  return resolveProductLink(href).url;
}

export function navigateUsecaseLink(path: string, navigate: (path: string) => void): void {
  const href = getUsecaseHref(path);
  if (/^https?:\/\//i.test(href)) window.location.assign(href);
  else navigate(href);
}
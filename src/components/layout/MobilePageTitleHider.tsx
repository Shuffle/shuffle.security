import { useEffect } from 'react';
import { useLocation } from '@/lib/router-compat';
import { getPageTitle } from '@/components/layout/IosWebViewNavHeader';

const HIDDEN_ATTR = 'data-mobile-title-hidden';

// Headings worded differently from the top navigation title of the same page.
const TITLE_ALIASES: Record<string, string[]> = {
  'admin overview': ['tenant admin'],
  'users & on-call': ['tenant admin'],
  'incident templates': ['case templates'],
  'ioc types': ['observables'],
  pipelines: ['tenzir pipelines'],
};

const titleWords = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word));

/**
 * True when an in-page heading says the same thing as the top navigation
 * title: the same text, a known alias, or a shorter form of it ("Assets" under
 * "Assets & Hosts", "Settings" under "User Settings"). A heading with words
 * the top navigation does not show is kept, since hiding it would lose them.
 */
export const headingRepeatsTitle = (headingText: string, pageTitle: string, path: string): boolean => {
  const heading = headingText.trim().toLowerCase();
  const title = pageTitle.trim().toLowerCase();
  if (!heading || !title) return false;
  if (heading === title) return true;
  if (TITLE_ALIASES[title]?.includes(heading)) return true;
  const headingWords = titleWords(heading);
  // The incident list heading follows the organization's own name for
  // incidents (for example "Cases"), which the top navigation does not use.
  if (path === '/incidents' && headingWords.length <= 2) return true;
  const allowed = new Set(titleWords(title));
  return headingWords.length > 0 && headingWords.every((word) => allowed.has(word));
};

/**
 * On mobile the page name is already shown in the top navigation header, so
 * the in-page heading with the same text is a duplicate. This hides that
 * secondary heading on small screens for every page, without each page
 * needing to know about the mobile header.
 */
export const MobilePageTitleHider = () => {
  const location = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia('(max-width: 599.95px)');

    const restore = () => {
      document.querySelectorAll<HTMLElement>(`[${HIDDEN_ATTR}]`).forEach((el) => {
        el.style.display = '';
        el.removeAttribute(HIDDEN_ATTR);
      });
    };

    const apply = () => {
      restore();
      if (!mq.matches) return;
      const main = document.querySelector('main');
      if (!main) return;
      // The page's main heading is the first large heading in the content.
      // The top navigation already names the page, so hide it and the short
      // description right after it on small screens.
      // Only hide a heading when it repeats the page title already shown
      // in the top navigation. On detail pages the heading is the item's own
      // name (a hostname, a vulnerability title), which is shown nowhere else.
      const pageTitle = getPageTitle(location.pathname).title;
      const path = location.pathname.replace(/\/$/, '') || '/';
      // Pages use different heading sizes, so look at the first couple of
      // large headings instead of one exact kind.
      const heading = Array.from(
        main.querySelectorAll<HTMLElement>('h1, h2, .MuiTypography-h4, .MuiTypography-h5'),
      )
        // A heading inside a form belongs to the prompt area (for example the
        // agent page's "What do you want to do?"), not a repeated page title.
        .filter((el) => (el.textContent || '').trim() && !el.closest('form'))
        .slice(0, 2)
        .find((el) => headingRepeatsTitle(el.textContent || '', pageTitle, path));
      if (!heading) return;
      const hide = (el: HTMLElement) => {
        el.style.display = 'none';
        el.setAttribute(HIDDEN_ATTR, 'true');
      };
      hide(heading);
      const isDescription = (el: Element | null): el is HTMLElement =>
        !!el && el instanceof HTMLElement &&
        (el.matches('p, .MuiTypography-body1, .MuiTypography-body2, .MuiTypography-subtitle1') );
      const next = heading.nextElementSibling;
      if (isDescription(next)) {
        hide(next);
      } else if (!next || next.matches('.MuiChip-root')) {
        const parentNext = heading.parentElement?.nextElementSibling ?? null;
        if (isDescription(parentNext)) hide(parentNext);
      }
    };

    apply();
    const timers = [50, 200, 600, 1200].map((ms) => window.setTimeout(apply, ms));
    const observer = new MutationObserver(() => apply());
    const main = document.querySelector('main');
    if (main) observer.observe(main, { childList: true, subtree: true });
    mq.addEventListener('change', apply);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      observer.disconnect();
      mq.removeEventListener('change', apply);
      restore();
    };
  }, [location.pathname]);

  return null;
};

export default MobilePageTitleHider;

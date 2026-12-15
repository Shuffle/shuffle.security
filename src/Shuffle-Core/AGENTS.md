# Shuffle-Core Library Rules

Rules for files under `src/Shuffle-Core/` (published as `@shuffleio/shuffle-core`). Read the root `AGENTS.md` as well.

## Alluvial loading
- Keep the real chart mounted during reads; publish independent tool and workflow answers separately, with stable app-ID keys and image-local fades, so slow reads do not replace the whole chart. Every variant uses pulsing placeholder slots for unresolved source, destination and webhook reads and `NODE_ARRIVAL_SX` for arriving tools; overview also holds slots during the host's account check (`overview.pending`). Preserve known and cached tools during reads instead of replacing them with placeholders or examples.
- Loading bubbles use the scoped `LOADING_BUBBLE_SX` for visible outlines and motion in both themes, and remain beneath pending logos until the image loads or fails.

## Report Export

- Report export is a shared library surface: `ExportReportDialog`, `REPORT_SECTIONS`/`visibleReportSections`, `buildSectionTable` and `buildReportPdf` are exported from the library entry, so any area of the platform or host app can offer the same section picker instead of building its own.
- The dashboards keep `buildDashboardPdf` because it also carries their captured charts and raw stats page. Other areas load rows with `buildSectionTable` and write them with `buildReportPdf`.
- New report sections go into `REPORT_SECTIONS` in `components/dashboard/exportReport.ts`, and the picker rule there stays covered by `components/dashboard/exportReport.test.ts`.

## Search
- Incident correlations require both `enableCorrelations` and the host's authenticated state in useUnifiedSearch; signed-out discovery excludes their requests, cached results, loading and errors. The same signed-out state hides cached organization workflows and applies public usecase visibility in every SearchDialog.
- Page results leave the product only through isExternalNavResult; a host passes `isLocalPath` for paths it also serves, so those links stay local in both popup and discovery.
- Usecase results open the usecase sidebar: hosts pass `onOpenUsecase` to SearchDialog and render UsecaseDrawer; only a host without it falls back to the usecase page.
- Result ordering lives in useUnifiedSearch (pages, then usecases filtered by the /usecases visibility rule, then documentation, then apps and other content); popup and documentation type indicators call searchResultIcon, so presentation stays consistent without copied selectors. Signed-out Ask about X redirects to /search with the selected text or page subject; the drawer shows the coming-soon notification, and the results page owns the support and agent-login actions.
- Discovery, command palette, and search results use useUnifiedSearch; source requests and matching live only in its shared helpers, so Algolia, tenant results, debounce, and cache behavior cannot drift. Resolve session headers after hydration; full discovery results are limited only when the popup presents its preview.

## App images
- An app without its own image resolves through `publicAppImage(name)` (publicAppImages.ts), the same lookup AppFallbackIcon, the app sidebar and chart bubbles use; add a missing logo to that map instead of handling it in one view.

## List loading
- `getDatastoreByCategory` requests a list's settings and total alongside the list, never after it, and a page's first list request never waits on one-time checks (such as the legacy incident migration): sequential reads before the first rows were the main cause of slow first content.

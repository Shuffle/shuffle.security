# Roadmap

- [x] Signed-out Ask about X opens the chat for a question, then submits to /docs?q=<question>; support and Shuffle-orange agent-login actions remain on results. Browser flow, privacy checks, and search tests pass.
- [x] Dashboard setup loading keeps the completed overview mounted instead of replaying it. Controlled refresh probe records one charts mount; the real signed-in backend is unavailable here.

- [x] Standardise documentation discovery, popup, and existing search results on one multi-type search implementation. Thirteen tests pass; controlled desktop/mobile checks verify result types, popup cache reuse, Enter and result navigation.

- [x] Consolidate getting-started documentation URLs with a permanent alias redirect preserving queries and section links; add the /usecases canonical without changing its indexing policy. Five tests and browser checks pass; changes await publication.
- [x] Keep `/` and `/features` accessible to signed-in browser users; preserve native-app entry behavior. Six targeted tests pass; controlled signed-in browser checks keep `/`, `/features`, `/docs` and `/mobile` at their chosen addresses with no page errors. Live session unavailable in the sandbox.
- [x] Check public-page entry points and shared sign-in handling for unwanted redirects to incidents: homepage, features, docs/articles/legal indexes and details, mobile, apps and details, usecases and details, public previews, demos, shared layouts and listeners. Only the browser homepage had an automatic incidents redirect; login entry and external pricing/blog redirects remain intentional.

- [x] Mobile app links: Google Play badge points at https://play.google.com/store/apps/details?id=shuffle.security; App Store badge shows a "Coming soon" state instead of linking (iOS app not published yet).
- [x] /mobile marketing page covers self-hosted Shuffle: hero and step 2 mention it, plus a "Works with your own Shuffle" section (your instance / your data / your rules) with install guide and self-hosted pricing links.
- [x] Loading speed: first page load kept light; on-demand panels (drawers, dialogs, detail tools) sideload in the background once the page has loaded.
- [ ] Loading speed follow-ups: Agents, Admin, Vulnerabilities and Incident detail pages are still the heaviest; the demo tour data still loads on every page; landing navbar animation library loads for signed-in users too.
- [x] /docs: remove the old illustration, show only the real alluvial chart with tenant data, wider on this page only, add buttons hidden; other placements unchanged.
- [x] /docs chart only: right side shows response actions (Isolate host, Patch vulnerability, Trigger re-scan); left shows 2 incident sources and 1 vulnerability source, 4 max.
- [x] /docs chart only: add Handle Phishing; route email, incident and vulnerability sources to their own actions; hide the bottom labels.

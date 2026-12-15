# Route rules

- First paint waits on nothing external: published pages inline styles.css (`INLINE_APP_CSS` in `__root.tsx`), fonts are `@font-face` rules in styles.css, and third-party scripts (Stripe) load from the route that uses them, never `__root.tsx`. Each of these added seconds to first paint on phones.

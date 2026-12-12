// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    build: {
      rolldownOptions: {
        experimental: {
          // Without this the bundler folds shared helpers into whichever lazy
          // file also uses them, so a page that needs one small helper is
          // forced to download an unrelated editor or agent bundle with it.
          chunkOptimization: { mergeCommonChunks: false },
        },
      },
    },
    server: {
      port: 8080,
      host: "0.0.0.0",
    },
    resolve: {
      alias: [
        // Internal Shuffle libraries vendored under src/ — point bare imports directly to
        // source entries so Vite never falls back to the package.json "module" (dist) field.
        { find: /^@\/Shuffle-Core$/, replacement: path.resolve(dirname, "./src/Shuffle-Core/index.tsx") },
        { find: /^@\/Shuffle-MCPs$/, replacement: path.resolve(dirname, "./src/Shuffle-MCPs/index.ts") },
        { find: /^@shuffleio\/shuffle-mcps$/, replacement: path.resolve(dirname, "./src/Shuffle-MCPs/index.ts") },
        { find: /^@shuffleio\/shuffle-core$/, replacement: path.resolve(dirname, "./src/Shuffle-Core/index.tsx") },
        // Search-only client: the full algoliasearch package ships clients this app never calls.
        { find: /^algoliasearch$/, replacement: path.resolve(dirname, "./src/lib/algoliaSearchLite.ts") },
      ],
    },
  },
});

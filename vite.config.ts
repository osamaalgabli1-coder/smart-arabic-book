// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { APP_SHELL_QUERY, OFFLINE_PAGES } from "./src/lib/offline-pages";

// Each publish precaches a fresh shell of every screen, matched to that build's assets.
const BUILD_ID = Date.now().toString(36);

export default defineConfig({
  plugins: [VitePWA({
    strategies: "generateSW",
    outDir: "dist/client",
    filename: "sw.js",
    injectRegister: null,
    registerType: "autoUpdate",
    manifest: false,
    devOptions: { enabled: false },
    workbox: {
      navigateFallback: null,
      globPatterns: ["**/*.{js,css,woff,woff2,png,jpg,jpeg,svg,webp,ico,webmanifest}", "offline.html"],
      additionalManifestEntries: OFFLINE_PAGES.map((path) => ({ url: `${path}?${APP_SHELL_QUERY}`, revision: BUILD_ID })),
      maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      skipWaiting: true,
      clientsClaim: true,
      runtimeCaching: [
        {
          urlPattern: ({ request, url }) => request.mode === "navigate" && !url.pathname.startsWith("/~oauth") && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/_serverFn/"),
          // Network first; when offline (or after 4s) serve the precached shell of the
          // same screen from this worker's build, then the local offline page.
          // This function is copied into the worker as text: keep it self-contained.
          handler: async ({ request, url }) => {
            const fromPrecache = async (path: string) => {
              for (const name of await caches.keys()) {
                if (!name.startsWith("workbox-precache")) continue;
                const hit = await (await caches.open(name)).match(path, { ignoreSearch: true });
                if (hit) return hit;
              }
              return undefined;
            };
            const local = async () => {
              const path = url.pathname.replace(/\/+$/, "") || "/";
              return (await fromPrecache(path)) ?? (await fromPrecache("/offline.html")) ?? Response.error();
            };
            const network = fetch(request);
            try {
              const first = await Promise.race([network, new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000))]);
              if (first) return first;
              const shell = await local();
              if (shell.type !== "error") { network.catch(() => undefined); return shell; }
              return await network;
            } catch {
              return local();
            }
          },
        },
        {
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.*-[a-zA-Z0-9_-]{8,}\.(js|css|woff2?|png|svg|webp)$/.test(url.pathname),
          handler: "CacheFirst",
          options: { cacheName: "muhaseb-hashed-assets", cacheableResponse: { statuses: [200] } },
        },
      ],
    },
  })],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});

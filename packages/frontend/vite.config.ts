import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-vite-plugin";
import wasm from "vite-plugin-wasm";
import { VitePWA } from "vite-plugin-pwa";
import topLevelAwait from "vite-plugin-top-level-await";
import { devtools } from "@tanstack/devtools-vite";
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    devtools({
      editor: {
        name: "VSCode",
        open: async (path, lineNumber, columnNumber) => {
          const { exec } = await import("node:child_process");
          exec(
            `code -g "${path.replaceAll("$", "\\$")}${lineNumber ? `:${lineNumber}` : ""}${columnNumber ? `:${columnNumber}` : ""}"`,
          );
        },
      },
    }),
    react(),
    TanStackRouterVite(),
    wasm(),
    VitePWA({
      devOptions: { enabled: true, type: "module" },

      registerType: "autoUpdate",
      manifest: {
        id: "gouv.beta.patrinotes",
        orientation: "portrait",
        short_name: "Patrinotes",
        name: "Patrinotes",
        scope: "/",
        start_url: "/",
        lang: "fr",
        icons: [
          {
            src: "icons/android-chrome-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "icons/android-chrome-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
        theme_color: "#FFFFFF",
      },
      manifestFilename: "manifest.webmanifest",
      injectManifest: {
        maximumFileSizeToCacheInBytes: 2097152 * 8,
        // globPatterns: ["**/*.{svg,woff2,js,wasm,css,html,png}"],
        globPatterns: ["**/*.{svg,woff2,js,mjs,wasm,css,html,png}"],
        globIgnores: ["**/admin*.js", "**/env.js", "**/swEnv.js", "pdfjs/**", "wa-sqlite-async.mjs"],
        rollupFormat: "es",
      },
      includeAssets: ["**/*.{svg,woff2,wasm,ttf}", "**/marianne_footer.png"],
      strategies: "injectManifest",
      srcDir: "src/service-worker",
      filename: "sw.ts",
    }),
  ],
  server: {
    host: "127.0.0.1",
  },
  optimizeDeps: {
    exclude: ["@journeyapps/wa-sqlite", "@powersync/web", "wa-sqlite", "workbox-precaching", "workbox-routing"],
    include: ["@powersync/web > js-logger"],
  },
  envDir: "../..",
  preview: {
    allowedHosts: [
      "app.patrinotes.beta.gouv.fr",
      "app.patrinotes.incubateur.net",
      "app.compte-rendu-vif.beta.gouv.fr",
      "compte-rendu-vif.incubateur.net",
      ".compte-rendu-vif.incubateur.net",
      "patrinotes.incubateur.net",
      "staging.patrinotes.incubateur.net",
    ],
  },
  build: {
    target: "esnext",
  },
  worker: {
    format: "es",
    plugins: () => [wasm(), topLevelAwait()],
  },
});

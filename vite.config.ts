import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // skipWaiting: the new SW activates immediately on install (no "waiting" state).
      // clientsClaim: the activated SW takes control of all open tabs right away.
      // Together these mean users get the new version on the very next navigation
      // instead of having to close and reopen the app.
      registerType: "prompt",
      injectRegister: "auto",
      includeAssets: ["favicon.svg"],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        // Network-first for navigation (HTML shell) — always try the network,
        // fall back to cache only when offline. This prevents stale shells.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: {
              cacheName: "dca-html-shell",
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
      manifest: {
        name:             "DCA Calculator",
        short_name:       "DCA",
        description:      "Dollar Cost Averaging Calculator",
        theme_color:      "#080808",
        background_color: "#080808",
        display:          "standalone",
        orientation:      "portrait",
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
    }),
  ],
});

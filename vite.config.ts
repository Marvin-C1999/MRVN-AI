import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "favicon.ico",
        "mrvn-favicon.ico",
        "mrvn-favicon-32.png",
        "apple-touch-icon.png",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable-512.png",
        "app-ads.txt",
      ],
      manifest: {
        id: "/",
        name: "MRVN AI",
        short_name: "MRVN AI",
        description:
          "MRVN AI Pro — Enterprise-grade Taglish AI assistant for coding, essays, file analysis, voice, and image creation.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#000000",
        theme_color: "#000000",
        lang: "en",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [
          /\.zip$/i,
          /\.apk$/i,
          /\.mp4$/i,
          /^\/api\//,
          /^\/app-ads\.txt$/i,
          /^\/\.well-known\//,
        ],
      },
    }),
  ],
  server: {
    hmr: false,
  },
});

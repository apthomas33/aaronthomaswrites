import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "aaronthomaswrites",
    compatibilityDate: "2026-12-30",
    assets: { notFoundHandling: "404-page" },
    domains: ["aaronthomaswrites.com", "www.aaronthomaswrites.com"],
    // Serve only on the .com, not on a second workers.dev address.
    workersDev: false,
    previewUrls: false,
  },
});

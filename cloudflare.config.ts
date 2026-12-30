import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "aaronthomaswrites",
    compatibilityDate: "2026-12-30",
    assets: { notFoundHandling: "404-page" },
  },
});

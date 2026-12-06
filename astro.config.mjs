// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://krosstack.com",
  trailingSlash: "always",
  build: { format: "directory" },
  // Astro's own dev toolbar sat on top of the page's buttons in the preview.
  devToolbar: { enabled: false },
});

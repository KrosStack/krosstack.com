// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://krosstack.com",
  trailingSlash: "always",
  build: { format: "directory" },
  // Astro's own dev toolbar sat on top of the page's buttons in the preview.
  devToolbar: { enabled: false },
  // The build writes a size condition in the short form (width<=899px) only when every browser listed here reads it.
  // Safari reads it from 16.4 on, and an older iPhone drops the whole phone layout with it. 15.4 is the first Safari
  // with the svh unit that layout stands on; the other entries are the build tool's own defaults.
  vite: { build: { cssTarget: ["chrome111", "edge111", "firefox114", "safari15.4", "ios15.4"] } },
});

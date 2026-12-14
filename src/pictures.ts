// The pictures other sites show for this one. The files in public/ are copies: the logo's generator draws them,
// outside this repository, at exactly these sizes.

// Shown when a link to the site is shared.
export const SHARE_PICTURE = {
  path: "/share.png",
  width: 1200,
  height: 630,
} as const;

// The logo a search engine may show for the business. It stands on its own blue square, so it also reads on white.
export const LOGO_PATH = "/logo.png";

// The page's icon as a PNG: search engines list no SVG among the icon formats they read.
export const ICON = { path: "/favicon.png", sizes: "192x192" } as const;
export const TOUCH_ICON_PATH = "/apple-touch-icon.png";

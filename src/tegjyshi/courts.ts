// The addresses of the pictures of the jacks, queens and kings on the website, by name: "court_hk" is the king of hearts.
const files = import.meta.glob<string>("./courts/*.webp", { eager: true, query: "?url", import: "default" });

export const COURTS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, address]) => [path.slice(path.lastIndexOf("/") + 1, -".webp".length), address]),
);

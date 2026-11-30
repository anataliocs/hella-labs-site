// Last significant content revision (YYYY-MM-DD) of pages whose content lives in the .astro file
// itself, with no content entry or data source to date them. Drives the sitemap <lastmod>
// (src/utils/sitemap.ts), so bump a date on real content edits, not on SEO/markup-only changes.
// Keyed by route path. Kept free of asset imports: astro.config.mjs loads it in Node.
export const pageUpdated: Record<string, string> = {
  "/brand-kit/": "2026-11-26",
  "/contact/": "2026-11-21",
};

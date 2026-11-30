// IndexNow (https://www.indexnow.org/) helpers for scripts/indexnow.ts. Plain Node: no
// import.meta.env or @src alias, so the script can import it with type stripping.
//
// The key below is served at /<key>.txt (public/<key>.txt), which proves to search engines that
// submissions for this host come from the site owner. IndexNow keys aren't secret.

export const INDEXNOW_KEY = "71b3ba34c6714c479fa9ac878631d8e6";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
// IndexNow accepts at most 10,000 URLs per request
const MAX_URLS_PER_REQUEST = 10_000;

/** Sitemap URL → its <lastmod> (undefined when the entry has none) */
export type SitemapEntries = Map<string, string | undefined>;

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export function parseSitemap(xml: string): SitemapEntries {
  const entries: SitemapEntries = new Map();
  for (const [, body] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>\s*([^<]+?)\s*<\/loc>/.exec(body)?.[1];
    if (!loc) continue;
    entries.set(decodeXml(loc), /<lastmod>\s*([^<]+?)\s*<\/lastmod>/.exec(body)?.[1]);
  }
  return entries;
}

/**
 * URLs that are new in `current`, or whose lastmod changed since `previous`. With no previous
 * sitemap (first run), every URL counts as changed.
 */
export function changedUrls(current: SitemapEntries, previous?: SitemapEntries): string[] {
  if (!previous) return [...current.keys()];
  return [...current]
    .filter(([url, lastmod]) => !previous.has(url) || previous.get(url) !== lastmod)
    .map(([url]) => url);
}

/** One request body per batch of URLs; URLs on other hosts are dropped (IndexNow rejects them). */
export function buildPayloads(site: string, urls: string[], key = INDEXNOW_KEY): IndexNowPayload[] {
  const { host, origin } = new URL(site);
  const sameHost = urls.filter((url) => new URL(url).host === host);
  const payloads: IndexNowPayload[] = [];
  for (let i = 0; i < sameHost.length; i += MAX_URLS_PER_REQUEST) {
    payloads.push({
      host,
      key,
      keyLocation: `${origin}/${key}.txt`,
      urlList: sameHost.slice(i, i + MAX_URLS_PER_REQUEST),
    });
  }
  return payloads;
}

function decodeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

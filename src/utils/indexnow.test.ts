import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPayloads, changedUrls, INDEXNOW_KEY, parseSitemap } from "@src/utils/indexnow";

const sitemap = (urls: [string, string?][]) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset>${urls
    .map(
      ([loc, lastmod]) =>
        `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`,
    )
    .join("")}</urlset>`;

describe("IndexNow key file", () => {
  it("is served from public/<key>.txt and contains only the key", () => {
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, "utf8").trim()).toBe(INDEXNOW_KEY);
  });
});

describe("parseSitemap", () => {
  it("reads loc and optional lastmod, decoding XML entities", () => {
    const entries = parseSitemap(
      sitemap([
        ["https://hellalabs.dev/", "2026-11-24T07:00:00.000Z"],
        ["https://hellalabs.dev/a/?x=1&amp;y=2"],
      ]),
    );
    expect([...entries]).toEqual([
      ["https://hellalabs.dev/", "2026-11-24T07:00:00.000Z"],
      ["https://hellalabs.dev/a/?x=1&y=2", undefined],
    ]);
  });
});

describe("changedUrls", () => {
  const previous = parseSitemap(
    sitemap([
      ["https://hellalabs.dev/", "2026-11-01"],
      ["https://hellalabs.dev/old/", "2026-10-01"],
      ["https://hellalabs.dev/undated/"],
    ]),
  );

  it("returns new URLs and URLs whose lastmod changed", () => {
    const current = parseSitemap(
      sitemap([
        ["https://hellalabs.dev/", "2026-11-24"],
        ["https://hellalabs.dev/old/", "2026-10-01"],
        ["https://hellalabs.dev/undated/"],
        ["https://hellalabs.dev/new/"],
      ]),
    );
    expect(changedUrls(current, previous)).toEqual([
      "https://hellalabs.dev/",
      "https://hellalabs.dev/new/",
    ]);
  });

  it("treats every URL as changed without a previous sitemap", () => {
    expect(changedUrls(previous)).toEqual([...previous.keys()]);
  });
});

describe("buildPayloads", () => {
  it("builds a request for the site host with the key location", () => {
    expect(
      buildPayloads("https://hellalabs.dev", [
        "https://hellalabs.dev/a/",
        "https://other.example/b/",
      ]),
    ).toEqual([
      {
        host: "hellalabs.dev",
        key: INDEXNOW_KEY,
        keyLocation: `https://hellalabs.dev/${INDEXNOW_KEY}.txt`,
        urlList: ["https://hellalabs.dev/a/"],
      },
    ]);
  });

  it("splits more than 10,000 URLs into batches and skips empty lists", () => {
    const urls = Array.from({ length: 10_001 }, (_, i) => `https://hellalabs.dev/p${i}/`);
    expect(buildPayloads("https://hellalabs.dev", urls).map((p) => p.urlList.length)).toEqual([
      10_000, 1,
    ]);
    expect(buildPayloads("https://hellalabs.dev", [])).toEqual([]);
  });
});

// Runs against the real src/content and src/pages folders (tests run from the repo root)
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { createLastmodResolver } from "@src/utils/sitemap";
import { pageUpdated } from "@src/data/pageUpdatedData";
import { videos } from "@src/data/videoData";

const site = "https://hellalabs.dev";
const lastmod = createLastmodResolver();

// Pages the sitemap filter in astro.config.mjs leaves out
const unlisted = ["/404/", "/contact/thanks/", "/blog/latest/"];

// Every non-dynamic route under src/pages, as a path like /blog/series/
function staticRoutes(dir = "src/pages"): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = join(entry.parentPath, entry.name);
    if (entry.isDirectory()) return staticRoutes(file);
    if (!entry.name.endsWith(".astro") || entry.name.includes("[")) return [];
    const route = relative("src/pages", file)
      .replace(/\.astro$/, "")
      .replace(/(^|\/)index$/, "");
    return [route ? `/${route}/` : "/"];
  });
}

function entryIds(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => f.replace(/\.mdx?$/, ""));
}

describe("createLastmodResolver", () => {
  it("dates a blog post from its frontmatter", () => {
    expect(lastmod(`${site}/solidity-lifecycle-testing-foundry-anvil/`)).toBeInstanceOf(Date);
  });

  it("dates feed pages from the newest post", () => {
    const home = lastmod(`${site}/`);
    expect(home).toBeInstanceOf(Date);
    expect(lastmod(`${site}/blog/`)).toEqual(home);
    expect(lastmod(`${site}/page/2/`)).toEqual(home);
    expect(lastmod(`${site}/tags/`)).toEqual(home);
  });

  it("returns undefined for a tag no post uses", () => {
    expect(lastmod(`${site}/tags/no-such-tag/`)).toBeUndefined();
  });

  it("gives every listed static page a content date", () => {
    const routes = staticRoutes().filter((r) => !unlisted.includes(r));
    expect(routes.length).toBeGreaterThan(5);
    for (const route of routes) {
      expect(lastmod(`${site}${route}`), route).toBeInstanceOf(Date);
    }
  });

  it("dates every service and project from its `updated` frontmatter", () => {
    for (const id of entryIds("src/content/services")) {
      expect(lastmod(`${site}/services/${id}/`), id).toBeInstanceOf(Date);
    }
    for (const id of entryIds("src/content/projects")) {
      expect(lastmod(`${site}/open-source/${id}/`), id).toBeInstanceOf(Date);
    }
  });

  it("dates listings from the newest entry they show", () => {
    const services = entryIds("src/content/services").map(
      (id) => lastmod(`${site}/services/${id}/`)?.getTime() ?? 0,
    );
    expect(lastmod(`${site}/web3-consultant-service-offerings/`)?.getTime()).toBe(
      Math.max(...services),
    );
    expect(lastmod(`${site}/videos/`)?.getTime()).toBe(
      Math.max(...videos.map((v) => new Date(v.uploadDate).getTime())),
    );
  });

  it("dates hand-written pages from pageUpdatedData", () => {
    for (const [path, date] of Object.entries(pageUpdated)) {
      expect(lastmod(`${site}${path}`), path).toEqual(new Date(date));
    }
  });

  it("dates Learn pages (Starlight docs) from their `lastUpdated` frontmatter", () => {
    expect(lastmod(`${site}/learn/`)).toBeInstanceOf(Date);
    expect(lastmod(`${site}/learn/basics/ethereum/`)).toBeInstanceOf(Date);
  });

  it("omits lastmod for a URL with no content date", () => {
    expect(lastmod(`${site}/services/no-such-service/`)).toBeUndefined();
    expect(lastmod(`${site}/no/such/page/`)).toBeUndefined();
  });
});

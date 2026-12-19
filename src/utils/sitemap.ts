// Build-time helper for @astrojs/sitemap (imported by astro.config.mjs; runs in Node).
// Resolves an accurate <lastmod> for every URL from content dates, never from the build or git
// commit time, since search engines only trust lastmod when it is consistently correct
// (changefreq/priority are ignored by Google, so they're not emitted):
// - Blog posts (/<slug>/): frontmatter `updated`, falling back to `date`
// - Tag pages (/tags/<tag>/): newest post carrying that tag
// - Feeds (/, /blog/, /page/N/, /tags/): newest post overall
// - /blog/series/: newest post that belongs to a series
// - Services, projects, team, careers: the entry's frontmatter `updated`
// - Listings (/web3-consultant-service-offerings/, /open-source/): newest entry they list
// - Learn pages (/learn/…, Starlight docs): the entry's frontmatter `lastUpdated`
// - /videos/: newest video `uploadDate`; /lighthouse-reports/: newest report `fetchTime`
// - Pages whose content lives in their .astro file: src/data/pageUpdatedData.ts
// A URL with no content date gets no <lastmod> rather than a misleading one.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pageUpdated } from "../data/pageUpdatedData";
import { videos } from "../data/videoData";
import { tagSlug } from "./text";

const blogDir = "src/content/blog";
const servicesDir = "src/content/services";
const projectsDir = "src/content/projects";
const pagesDir = "src/content/pages";
const reportsDir = "src/assets/reports";
const docsDir = "src/content/docs";
const feedRoutes = ["", "blog", "page"];

interface PostMeta {
  modified: Date;
  tags: string[];
  inSeries: boolean;
}

function toDate(value: string | undefined): Date | undefined {
  const date = value ? new Date(value) : undefined;
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
}

function parseDate(frontmatter: string, field: string): Date | undefined {
  return toDate(new RegExp(`^${field}:\\s*["']?([^"'\\n]+)["']?\\s*$`, "m").exec(frontmatter)?.[1]);
}

// Supports both `tags: ["A", "B"]` and a YAML block list
function parseTags(frontmatter: string): string[] {
  const inline = /^tags:\s*\[(.*)\]\s*$/m.exec(frontmatter);
  const block = /^tags:\s*\n((?:\s+-\s.*\n?)+)/m.exec(frontmatter);
  const raw = inline ? inline[1].split(",") : (block?.[1].split("\n") ?? []);
  return raw
    .map((tag) =>
      tag
        .replace(/^\s*-\s*/, "")
        .trim()
        .replace(/^["']|["']$/g, ""),
    )
    .filter(Boolean);
}

// Frontmatter of every MD/MDX entry in a content folder, keyed by entry id (file name)
function readFrontmatter(dir: string): Map<string, string> {
  const entries = new Map<string, string>();
  if (!existsSync(dir)) return entries;
  for (const file of readdirSync(dir)) {
    if (!/\.mdx?$/.test(file)) continue;
    const frontmatter = /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(dir, file), "utf8"))?.[1];
    if (frontmatter) entries.set(file.replace(/\.mdx?$/, ""), frontmatter);
  }
  return entries;
}

function readPosts(): Map<string, PostMeta> {
  const posts = new Map<string, PostMeta>();
  for (const [id, frontmatter] of readFrontmatter(blogDir)) {
    const modified = parseDate(frontmatter, "updated") ?? parseDate(frontmatter, "date");
    if (modified) {
      posts.set(id, {
        modified,
        tags: parseTags(frontmatter),
        inSeries: /^series:/m.test(frontmatter),
      });
    }
  }
  return posts;
}

// `updated` frontmatter of every entry in a content folder, keyed by entry id
function readUpdated(dir: string): Map<string, Date | undefined> {
  return new Map(
    [...readFrontmatter(dir)].map(([id, frontmatter]) => [id, parseDate(frontmatter, "updated")]),
  );
}

// Starlight docs (nested folders, served at their path): `lastUpdated`, keyed by route path
function readDocs(): [string, Date | undefined][] {
  if (!existsSync(docsDir)) return [];
  return readdirSync(docsDir, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.mdx?$/.test(file))
    .map((file) => {
      const route = file.replace(/\.mdx?$/, "").replace(/(^|\/)index$/, "");
      const frontmatter =
        /^---\n([\s\S]*?)\n---/.exec(readFileSync(join(docsDir, file), "utf8"))?.[1] ?? "";
      return [route ? `/${route}/` : "/", parseDate(frontmatter, "lastUpdated")];
    });
}

// fetchTime of every saved Lighthouse JSON report
function readReportDates(): (Date | undefined)[] {
  if (!existsSync(reportsDir)) return [];
  return readdirSync(reportsDir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      const report = JSON.parse(readFileSync(join(reportsDir, file), "utf8")) as {
        fetchTime?: string;
      };
      return toDate(report.fetchTime);
    });
}

function newest(dates: (Date | undefined)[]): Date | undefined {
  return dates.reduce<Date | undefined>((max, d) => (d && (!max || d > max) ? d : max), undefined);
}

export function createLastmodResolver(base = "/"): (url: string) => Date | undefined {
  const posts = readPosts();
  const all = [...posts.values()];
  const newestPost = newest(all.map((p) => p.modified));
  const services = readUpdated(servicesDir);
  const projects = readUpdated(projectsDir);
  const pages = readUpdated(pagesDir);
  const prefix = base.replace(/\/$/, "");

  // Fixed routes dated from the content they show
  const fixed = new Map<string, Date | undefined>([
    ["/blog/series/", newest(all.filter((p) => p.inSeries).map((p) => p.modified))],
    ["/web3-consultant-service-offerings/", newest([...services.values()])],
    ["/open-source/", newest([pages.get("open-source"), ...projects.values()])],
    ["/videos/", newest(videos.map((v) => toDate(v.uploadDate)))],
    ["/lighthouse-reports/", newest(readReportDates())],
    ...readDocs(),
    ...Object.entries(pageUpdated).map(([path, date]) => [path, toDate(date)] as const),
  ]);

  return (url) => {
    const segments = new URL(url).pathname.slice(prefix.length).split("/").filter(Boolean);
    const [first = "", second] = segments;
    const path = `/${segments.map((s) => `${s}/`).join("")}`;

    if (segments.length === 1 && posts.has(first)) return posts.get(first)?.modified;
    if (first === "tags") {
      if (!second) return newestPost;
      return newest(
        all.filter((p) => p.tags.some((t) => tagSlug(t) === second)).map((p) => p.modified),
      );
    }
    if (fixed.has(path)) return fixed.get(path);
    if (feedRoutes.includes(first)) return newestPost;
    if (segments.length === 2 && first === "services") return services.get(second);
    if (segments.length === 2 && first === "open-source") return projects.get(second);
    if (segments.length === 1) return pages.get(first);
    return undefined;
  };
}

let sharedResolver: ((url: string) => Date | undefined) | undefined;

// Shared resolver for page rendering (MainLayout's WebPage dateModified), so structured data and
// the sitemap agree. Content is read once per build.
export function lastmodFor(url: string): Date | undefined {
  sharedResolver ??= createLastmodResolver(import.meta.env.BASE_URL);
  return sharedResolver(url);
}

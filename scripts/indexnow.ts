// Submits changed URLs to IndexNow (Bing, Yandex, Seznam, Naver, …), run by
// .github/workflows/indexnow.yml once a deploy is live.
//
//   pnpm indexnow [--previous <dir>] [--dist <dir>] [--site <url>] [--dry-run]
//
// Compares the built sitemap(s) in dist/ with the ones in --previous (submitted last time) and
// submits the URLs that are new or have a new <lastmod>. Without --previous every URL is sent.
// Run `pnpm build` first.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  buildPayloads,
  changedUrls,
  INDEXNOW_ENDPOINT,
  parseSitemap,
  type SitemapEntries,
} from "../src/utils/indexnow.ts";

// Same as `site` in astro.config.mjs
const DEFAULT_SITE = "https://hellalabs.dev";

const { values } = parseArgs({
  options: {
    previous: { type: "string" },
    dist: { type: "string", default: "dist" },
    site: { type: "string", default: DEFAULT_SITE },
    "dry-run": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (values.help) {
  process.stdout.write(
    "Usage: pnpm indexnow [--previous <dir>] [--dist <dir>] [--site <url>] [--dry-run]\n",
  );
  process.exit(0);
}

const current = readSitemaps(values.dist);
if (!current) {
  console.error(`✖ No sitemap-N.xml in ${values.dist}/: run \`pnpm build\` first`);
  process.exit(1);
}

const previous = values.previous ? readSitemaps(values.previous) : undefined;
if (values.previous && !previous) {
  console.warn(`⚠ No sitemap-N.xml in ${values.previous}/: submitting every URL`);
}

const payloads = buildPayloads(values.site, changedUrls(current, previous));
if (payloads.length === 0) {
  process.stdout.write("✔ No changed URLs to submit\n");
  process.exit(0);
}

let failed = false;
for (const payload of payloads) {
  process.stdout.write(`→ ${payload.urlList.length} URL(s)\n`);
  for (const url of payload.urlList) process.stdout.write(`  ${url}\n`);
  if (values["dry-run"]) continue;

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  // 200 OK and 202 Accepted (key validation pending) both mean the submission was received
  if (response.ok) {
    process.stdout.write(`✔ IndexNow responded ${response.status}\n`);
  } else {
    console.error(`✖ IndexNow responded ${response.status}: ${await response.text()}`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);

// Every URL in the sitemap-N.xml files @astrojs/sitemap wrote to `dir` (not the index), or
// undefined when there are none
function readSitemaps(dir: string): SitemapEntries | undefined {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^sitemap-\d+\.xml$/.test(f)) : [];
  if (files.length === 0) return undefined;
  return new Map(files.flatMap((f) => [...parseSitemap(readFileSync(join(dir, f), "utf8"))]));
}

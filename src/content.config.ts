import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { z } from "astro/zod";
import { seriesIds } from "@src/data/seriesData";
import { techKeys } from "@src/data/techStackData";

// Hex color like "#4643ec"

// Call to action box rendered at the end of service pages
const cta = z.object({
  title: z.string(),
  text: z.string(),
  label: z.string(),
  href: z.string().default("/contact/"),
});

// Blog posts, served at the site root (/<id>/) like the original Jekyll permalinks
const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // Shorter title for the <title> tag and share cards, " | Hella Labs" appended (keep it
      // ≤ 52 chars so the whole tag fits search results). Defaults to `title`; the H1 always uses `title`.
      seoTitle: z.string().max(52).optional(),
      description: z.string(),
      date: z.coerce.date(),
      // Last significant revision; drives sitemap <lastmod>, dateModified and
      // article:modified_time (defaults to `date`)
      updated: z.coerce.date().optional(),
      image: image(),
      imageAlt: z.string(),
      tags: z.array(z.string()).default([]),
      // Language/technology tiles shown under the byline (keys from src/data/techStackData.ts)
      techStack: z.array(z.enum(techKeys)).default([]),
      // Multi-part series (ids and names in src/data/seriesData.ts), linked in order of `part`
      series: z.object({ id: z.enum(seriesIds), part: z.number().int().positive() }).optional(),
      // TechArticle proficiencyLevel in the post's JSON-LD
      proficiencyLevel: z.enum(["Beginner", "Expert"]).default("Beginner"),
      // Listed in the sidebar "Featured posts" widget
      featured: z.boolean().default(false),
    }),
});

// Last significant content revision (YYYY-MM-DD) of a page with no publish date. Drives the
// sitemap <lastmod>, so bump it on real content edits, not on SEO/markup-only changes.
const updated = z.coerce.date();

// Service offerings (/services/<id>/), ordered by `order` on the services index
const services = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/services" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // Shorter title for the <title> tag and share cards, " | Hella Labs" appended (keep it
      // ≤ 52 chars so the whole tag fits search results). Defaults to `title`; the H1 always uses `title`.
      seoTitle: z.string().max(52).optional(),
      // Shorter title for the services index card (defaults to `title`)
      cardTitle: z.string().optional(),
      description: z.string(),
      image: image(),
      imageAlt: z.string(),
      icon: z.string(),
      type: z.enum(["Build", "Launch"]),
      order: z.number(),
      updated,
      cta,
      // Technologies the page covers (keys from src/data/techStackData.ts), output as JSON-LD
      // `mentions`. Not rendered.
      techStack: z.array(z.enum(techKeys)).default([]),
    }),
});

// Open-source projects (/open-source/<id>/). The card fields feed the /open-source/ listing.
const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      image: image(),
      imageAlt: z.string(),
      icon: z.string(),
      order: z.number(),
      tagline: z.string(),
      summary: z.string(),
      // Short wins for the listing card; **bold** is supported
      highlights: z.array(z.string()),
      github: z.url(),
      // npm package page; omit for projects not published to npm (e.g. Go binaries)
      npm: z.url().optional(),
      // Documentation site (listing card link)
      docs: z.url().optional(),
      // ethereum.org developer tools listing (listing card link)
      ethereumOrg: z.url().optional(),
      // pkg.go.dev page, for Go modules
      goPackage: z.url().optional(),
      // Open Source Insights (deps.dev) page: dependencies, advisories, OpenSSF Scorecard
      insights: z.url().optional(),
      // Output as JSON-LD `programmingLanguage` / `runtimePlatform`
      language: z.string().default("TypeScript"),
      runtime: z.string().optional(),
      // Latest release published to npm, and its SPDX license id. Output as JSON-LD
      // `version`/`license`, so bump `version` with each release.
      version: z.string().regex(/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/, "Use a semver version"),
      license: z.string(),
      // Pre-release stage, shown as a label next to the title on the /open-source/ listing card
      stage: z.enum(["Alpha", "Beta"]).optional(),
      updated,
      // Technologies the project builds on (keys from src/data/techStackData.ts), output as
      // JSON-LD `mentions`. Not rendered.
      techStack: z.array(z.enum(techKeys)).default([]),
    }),
});

// Standalone long-form pages (team, open-source overview)
const pages = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/pages" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      image: image(),
      imageAlt: z.string(),
      // Shown above the title in the icon header style
      icon: z.string().optional(),
      updated,
      // Organizations the page names (employers, schools, conferences, platforms), output as
      // JSON-LD `mentions` so search engines can link them to known entities
      mentions: z
        .array(
          z.object({
            name: z.string(),
            url: z.url(),
            type: z.enum(["Organization", "EducationalOrganization"]).default("Organization"),
          }),
        )
        .default([]),
    }),
});

// Lighthouse audits of the live site (/lighthouse-reports/). Each entry is a Lighthouse JSON
// export saved next to its HTML report of the same name (e.g. lighthouse-mobile.{json,html}).
// Only the summary fields are kept; the full detail lives in the embedded HTML report.
const lighthouseScore = z.number().min(0).max(1).nullable();
const reports = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/assets/reports" }),
  schema: z.object({
    lighthouseVersion: z.string(),
    fetchTime: z.coerce.date(),
    finalDisplayedUrl: z.url(),
    configSettings: z.object({
      formFactor: z.enum(["mobile", "desktop"]),
      throttlingMethod: z.string(),
    }),
    categories: z.record(z.string(), z.object({ title: z.string(), score: lighthouseScore })),
    audits: z.record(
      z.string(),
      z.object({
        title: z.string(),
        score: lighthouseScore,
        displayValue: z.string().optional(),
      }),
    ),
  }),
});

// Learn section (/learn/…), rendered by Starlight with its own layout. Entries live under
// src/content/docs/learn/ so their URLs sit under /learn/; `lastUpdated` drives the sitemap <lastmod>.
// `summary` is a one-line explainer (see below). `related` lists other guides (by id, e.g. "learn/basics/ether") for the page's "Keep learning"
// cards (src/components/learn/RelatedGuides.astro) and its JSON-LD relatedLink.
const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema({
    extend: z.object({
      // One plain-English line on what the term is: the hover explainer on links to the guide
      // (src/components/starlight/MarkdownContent.astro) and the guide's card blurb
      summary: z.string().max(140).optional(),
      related: z.array(reference("docs")).default([]),
    }),
  }),
});

export const collections = { blog, services, projects, pages, reports, docs };

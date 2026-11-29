// SEO helpers: absolute URLs, title/description builders and JSON-LD.
import { siteData } from "@src/data/siteData";
import { footerSocialLinks, telegramLink } from "@src/data/socialData";
import { url } from "@src/utils/path";
import { tagSlug } from "@src/utils/text";

type JsonLd = Record<string, unknown>;

// Absolute URL (site + BASE_URL + path, trailing slash on pages) for canonicals, OG and JSON-LD
export function absoluteUrl(path: string): string {
  return new URL(url(path), import.meta.env.SITE).href;
}

// Trims to the last full word under `max` characters
export function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

// "Team" → "Team | Hella Labs"
export function withBrand(title: string): string {
  return `${title} | ${siteData.name}`;
}

const organizationId = `${absoluteUrl("/")}#organization`;
const websiteId = `${absoluteUrl("/")}#website`;
// Every external profile linked in the footer, plus Telegram (the RSS feed is on-site, so it's skipped)
const sameAs = [...footerSocialLinks, telegramLink]
  .map((s) => s.href)
  .filter((href) => href.startsWith("http"));

// Organization + WebSite, output on every page so other nodes can reference them by @id
export function siteJsonLd(logoUrl: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: siteData.name,
        legalName: siteData.legalName,
        description: siteData.description,
        url: absoluteUrl("/"),
        logo: logoUrl,
        sameAs,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: siteData.title,
        description: siteData.description,
        url: absoluteUrl("/"),
        inLanguage: "en",
        publisher: { "@id": organizationId },
      },
    ],
  };
}

export function webPageJsonLd(page: { title: string; description: string; path: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.title,
    description: page.description,
    url: absoluteUrl(page.path),
    isPartOf: { "@id": websiteId },
  };
}

export function breadcrumbJsonLd(crumbs: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export interface JsonLdImage {
  url: string;
  width: number;
  height: number;
}

// ImageObject with every property Google reads (url/contentUrl, size, caption)
function imageObject(image: JsonLdImage, caption: string, id?: string): JsonLd {
  return {
    "@type": "ImageObject",
    ...(id ? { "@id": id } : {}),
    url: image.url,
    contentUrl: image.url,
    width: image.width,
    height: image.height,
    caption,
    encodingFormat: image.url.endsWith(".png") ? "image/png" : "image/jpeg",
  };
}

// TechArticle for a blog post. Nested nodes (author, publisher, image, page, series) are written
// out in full rather than as bare @id references, so each is valid on its own.
export function techArticleJsonLd(post: {
  title: string;
  description: string;
  path: string;
  image: JsonLdImage;
  imageAlt: string;
  date: Date;
  updated?: Date;
  tags: string[];
  // Names of the languages/tools the post needs (TechArticle `dependencies`)
  dependencies: string[];
  proficiencyLevel: "Beginner" | "Expert";
  wordCount: number;
  readingMinutes: number;
  authorImage: JsonLdImage;
  logo: JsonLdImage;
  series?: { id: string; name: string; description: string; part: number };
}): JsonLd {
  const pageUrl = absoluteUrl(post.path);
  const modified = post.updated ?? post.date;
  const authorUrl = absoluteUrl(siteData.author.href);
  const organization = {
    "@type": "Organization",
    "@id": organizationId,
    name: siteData.name,
    legalName: siteData.legalName,
    url: absoluteUrl("/"),
    logo: imageObject(post.logo, `${siteData.name} logo`, `${absoluteUrl("/")}#logo`),
    sameAs,
  };
  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteData.title,
    url: absoluteUrl("/"),
    inLanguage: "en",
    publisher: { "@id": organizationId },
  };
  const image = imageObject(post.image, post.imageAlt, `${pageUrl}#primaryimage`);

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${pageUrl}#article`,
    url: pageUrl,
    name: post.title,
    headline: clip(post.title, 110),
    description: post.description,
    abstract: post.description,
    image,
    thumbnailUrl: post.image.url,
    datePublished: post.date.toISOString(),
    dateCreated: post.date.toISOString(),
    dateModified: modified.toISOString(),
    author: {
      "@type": "Person",
      "@id": `${authorUrl}#${tagSlug(siteData.author.name)}`,
      name: siteData.author.name,
      url: authorUrl,
      image: imageObject(post.authorImage, siteData.author.name),
      sameAs: [siteData.footer.builtBy.href],
      worksFor: { "@id": organizationId },
    },
    publisher: organization,
    copyrightHolder: { "@id": organizationId },
    copyrightYear: post.date.getUTCFullYear(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
      url: pageUrl,
      name: post.title,
      description: post.description,
      inLanguage: "en",
      datePublished: post.date.toISOString(),
      dateModified: modified.toISOString(),
      primaryImageOfPage: { "@id": `${pageUrl}#primaryimage` },
      isPartOf: website,
    },
    isPartOf: post.series
      ? {
          "@type": "CreativeWorkSeries",
          "@id": `${absoluteUrl("/blog/series/")}#${post.series.id}`,
          name: post.series.name,
          description: post.series.description,
          url: `${absoluteUrl("/blog/series/")}#${post.series.id}`,
          publisher: { "@id": organizationId },
        }
      : { "@id": websiteId },
    ...(post.series ? { position: post.series.part } : {}),
    articleSection: post.tags[0] ?? "Blog",
    keywords: post.tags.join(", "),
    about: post.tags.map((name) => ({ "@type": "Thing", name })),
    dependencies: post.dependencies.join(", "),
    proficiencyLevel: post.proficiencyLevel,
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingMinutes}M`,
    inLanguage: "en",
    isAccessibleForFree: true,
  };
}

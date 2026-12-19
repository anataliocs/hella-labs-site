// SEO helpers: absolute URLs, title/description builders and JSON-LD.
import { siteData } from "@src/data/siteData";
import { footerSocialLinks, telegramLink } from "@src/data/socialData";
import { teamMembers, type TeamMember, type TeamOrganization } from "@src/data/teamData";
import { techStack, type TechKey } from "@src/data/techStackData";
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

// ISO 8601 date-time with an explicit UTC offset in the site's time zone, e.g.
// "2025-08-05T02:29:35-04:00", instead of toISOString()'s "…Z" (for datePublished/dateModified
// and article:published_time/modified_time)
export function isoDateTime(date: Date, timeZone: string = siteData.timeZone): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZoneName: "longOffset",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  // "GMT-04:00" → "-04:00"; plain "GMT" is UTC
  const offset = String(parts.timeZoneName).replace("GMT", "") || "+00:00";
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${offset}`;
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
export function siteJsonLd(logo: JsonLdImage): JsonLd {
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
        logo: logoImageObject(logo),
        image: { "@id": logoId },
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

// The most specific schema.org WebPage subtype for each kind of page:
// - AboutPage: the team page (about the organization and its people)
// - CollectionPage: listings (blog archive, feed pages, topics, series, services, projects, videos)
// - ContactPage: the contact form
// - ItemPage: the detail page for one thing (a service or an open-source project)
// - WebPage: anything else (home, careers, brand kit, Lighthouse reports)
export type WebPageType = "WebPage" | "AboutPage" | "CollectionPage" | "ContactPage" | "ItemPage";

export const organizationRef = { "@id": organizationId };

// The parts of a page voice and AI assistants should read aloud: elements marked `data-speakable`
// (each page's <h1> and intro) and the opening paragraph of rendered Markdown/MDX (`Prose`)
const speakable = {
  "@type": "SpeakableSpecification",
  cssSelector: ["[data-speakable]", "[data-prose] > p:first-of-type"],
};
export const websiteRef = { "@id": websiteId };

// An external entity a page names, linked to its official site so it can be disambiguated
export interface Mention {
  name: string;
  url: string;
  type?: string;
}

export function mentionJsonLd({ name, url: href, type = "Thing" }: Mention): JsonLd {
  return { "@type": type, name, url: href, sameAs: href };
}

// Tech stack keys → mentions (languages as ComputerLanguage, everything else as Thing)
export function techMentions(keys: readonly TechKey[]): JsonLd[] {
  return keys.map((key) => {
    const tech: { name: string; url: string; language?: boolean } = techStack[key];
    return mentionJsonLd({
      name: tech.name,
      url: tech.url,
      type: tech.language ? "ComputerLanguage" : "Thing",
    });
  });
}

// Ordered list of the items a CollectionPage lists. `url` may be a site path or an absolute URL;
// `item` embeds the full node (e.g. a VideoObject) instead of a bare name + url.
export function itemListJsonLd(items: { name: string; url: string; item?: JsonLd }[]): JsonLd {
  return {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((item, i) =>
      item.item
        ? { "@type": "ListItem", position: i + 1, item: item.item }
        : {
            "@type": "ListItem",
            position: i + 1,
            name: item.name,
            url: item.url.startsWith("http") ? item.url : absoluteUrl(item.url),
          },
    ),
  };
}

// A YouTube video, with the fields Google needs for video results (name, thumbnail, upload date)
export function youTubeVideoJsonLd(video: {
  id: string;
  title: string;
  description: string;
  uploadDate: string;
  duration: string;
}): JsonLd {
  const watchUrl = `https://www.youtube.com/watch?v=${video.id}`;
  return {
    "@type": "VideoObject",
    "@id": `${watchUrl}#video`,
    name: video.title,
    description: video.description,
    thumbnailUrl: [`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`],
    uploadDate: video.uploadDate,
    duration: video.duration,
    url: watchUrl,
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.id}`,
    publisher: organizationRef,
    inLanguage: "en",
    isAccessibleForFree: true,
  };
}

const teamUrl = absoluteUrl(siteData.author.href);

function teamOrganizationJsonLd({ name, url: href, type = "Organization" }: TeamOrganization) {
  return { "@type": type, name, url: href, sameAs: href };
}

// Undefined for an empty list, so the property is left out of the JSON
function nonEmpty<T>(items: T[] | undefined): T[] | undefined {
  return items?.length ? items : undefined;
}

// A team member, with the same @id everywhere (team page and blog bylines). Carries the E-E-A-T
// signals search engines and AI assistants look for: role, expertise, education, credentials,
// affiliations and the external profiles that confirm who the person is.
export function personJsonLd(member: TeamMember): JsonLd {
  return {
    "@type": "Person",
    "@id": `${teamUrl}#${tagSlug(member.name)}`,
    name: member.name,
    jobTitle: member.jobTitle || undefined,
    description: member.description,
    url: teamUrl,
    sameAs: member.sameAs,
    worksFor: [organizationRef, ...(member.worksFor ?? []).map(teamOrganizationJsonLd)],
    knowsAbout: nonEmpty(member.knowsAbout),
    alumniOf: nonEmpty(member.alumniOf?.map(teamOrganizationJsonLd)),
    memberOf: nonEmpty(member.memberOf?.map(teamOrganizationJsonLd)),
    hasCredential: nonEmpty(
      member.hasCredential?.map((c) => ({
        "@type": "EducationalOccupationalCredential",
        name: c.name,
        credentialCategory: c.category,
        recognizedBy: teamOrganizationJsonLd(c.recognizedBy),
        url: c.url,
      })),
    ),
  };
}

export function webPageJsonLd(page: {
  title: string;
  description: string;
  path: string;
  type?: WebPageType;
  // What the page is about (often the organization, a topic or the website)
  about?: JsonLd | JsonLd[];
  // The thing the page describes or lists (Service, SoftwareSourceCode, ItemList, …)
  mainEntity?: JsonLd;
  // Other entities the page names
  mentions?: JsonLd[];
  hasPart?: JsonLd[];
}): JsonLd {
  const pageUrl = absoluteUrl(page.path);
  return {
    "@context": "https://schema.org",
    "@type": page.type ?? "WebPage",
    "@id": `${pageUrl}#webpage`,
    name: page.title,
    description: page.description,
    url: pageUrl,
    inLanguage: "en",
    isPartOf: websiteRef,
    speakable,
    about: page.about,
    mainEntity: page.mainEntity,
    mentions: page.mentions?.length ? page.mentions : undefined,
    hasPart: page.hasPart?.length ? page.hasPart : undefined,
  };
}

// Service offering, for the mainEntity of its ItemPage
export function serviceJsonLd(service: {
  name: string;
  description: string;
  path: string;
  category: string;
  image: string;
}): JsonLd {
  const pageUrl = absoluteUrl(service.path);
  return {
    "@type": "Service",
    "@id": `${pageUrl}#service`,
    name: service.name,
    description: service.description,
    url: pageUrl,
    image: service.image,
    category: service.category,
    provider: organizationRef,
    brand: organizationRef,
    areaServed: "Worldwide",
  };
}

// Our open-source projects a page links to (by repo URL or /open-source/<id>/ path), as
// SoftwareSourceCode mentions that share the @id of the project's own page
export function linkedProjectMentions(
  body: string,
  projects: {
    id: string;
    data: {
      title: string;
      description: string;
      github: string;
      npm?: string;
      version: string;
      license: string;
    };
  }[],
): JsonLd[] {
  return projects
    .filter((p) => body.includes(p.data.github) || body.includes(`/open-source/${p.id}/`))
    .map((p) =>
      softwareSourceCodeJsonLd({
        name: p.data.title,
        description: p.data.description,
        path: `/open-source/${p.id}/`,
        github: p.data.github,
        npm: p.data.npm,
        version: p.data.version,
        license: p.data.license,
      }),
    );
}

// Open-source project, for the mainEntity of its ItemPage
export function softwareSourceCodeJsonLd(project: {
  name: string;
  description: string;
  path: string;
  github: string;
  npm?: string;
  // Latest published release (semver) and SPDX license id, e.g. "MIT"
  version: string;
  license: string;
  image?: string;
  language?: string;
  runtime?: string;
}): JsonLd {
  const pageUrl = absoluteUrl(project.path);
  return {
    "@type": "SoftwareSourceCode",
    "@id": `${pageUrl}#software`,
    name: project.name,
    description: project.description,
    url: pageUrl,
    image: project.image,
    codeRepository: project.github,
    sameAs: project.npm ? [project.github, project.npm] : [project.github],
    version: project.version,
    license: `https://spdx.org/licenses/${project.license}.html`,
    programmingLanguage: project.language && {
      "@type": "ComputerLanguage",
      name: project.language,
    },
    runtimePlatform: project.runtime,
    author: organizationRef,
    publisher: organizationRef,
    isAccessibleForFree: true,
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

const imageFormats: Record<string, string> = {
  avif: "image/avif",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

// ImageObject with every property Google reads: url/contentUrl, size, MIME type, caption, and the
// image rights metadata (creator, credit, copyright, where to license it). Every image on the site
// is a Hella Labs asset, so Hella Labs is the default creator and copyright holder.
function imageObject(
  image: JsonLdImage,
  options: {
    caption: string;
    id?: string;
    // The page's main image (primaryImageOfPage)
    representativeOfPage?: boolean;
    // Year for the copyright notice; defaults to the current year
    year?: number;
  },
): JsonLd {
  const extension = new URL(image.url).pathname.split(".").pop()?.toLowerCase() ?? "";
  const year = options.year ?? new Date().getUTCFullYear();
  return {
    "@type": "ImageObject",
    "@id": options.id,
    url: image.url,
    contentUrl: image.url,
    width: image.width,
    height: image.height,
    name: options.caption,
    caption: options.caption,
    encodingFormat: imageFormats[extension],
    inLanguage: "en",
    representativeOfPage: options.representativeOfPage,
    creator: organizationRef,
    creditText: siteData.name,
    copyrightHolder: organizationRef,
    copyrightYear: year,
    copyrightNotice: `© ${year} ${siteData.legalName}`,
    license: siteData.imageLicense,
    acquireLicensePage: absoluteUrl("/contact/"),
  };
}

const logoId = `${absoluteUrl("/")}#logo`;

function logoImageObject(logo: JsonLdImage): JsonLd {
  return imageObject(logo, { caption: `${siteData.name} logo`, id: logoId });
}

// Adds the page's share image as primaryImageOfPage to a WebPage node (one built by
// webPageJsonLd, recognised by its "#webpage" @id) that doesn't set its own
export function withPrimaryImage(node: JsonLd, image: JsonLdImage, caption: string): JsonLd {
  const id = typeof node["@id"] === "string" ? node["@id"] : "";
  if (!id.endsWith("#webpage") || node.primaryImageOfPage) return node;
  return {
    ...node,
    primaryImageOfPage: imageObject(image, {
      caption,
      id: id.replace(/#webpage$/, "#primaryimage"),
      representativeOfPage: true,
    }),
  };
}

// A content date for dateModified. Date-only frontmatter (`updated: 2026-11-24`) parses to UTC
// midnight, which isoDateTime would shift to the previous day in the site time zone, so those
// stay plain dates; real timestamps keep their time and offset.
export function contentDate(date: Date): string {
  const midnightUtc =
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0;
  return midnightUtc ? date.toISOString().slice(0, 10) : isoDateTime(date);
}

// Adds dateModified to a WebPage node (recognised by its "#webpage" @id) that doesn't set its
// own. The date comes from the same content dates as the sitemap's <lastmod>.
export function withDateModified(node: JsonLd, date: Date | undefined): JsonLd {
  const id = typeof node["@id"] === "string" ? node["@id"] : "";
  if (!date || !id.endsWith("#webpage") || node.dateModified) return node;
  return { ...node, dateModified: contentDate(date) };
}

// TechArticle for a blog post. Nested nodes (author, publisher, image, page, series) are written
// out in full rather than as bare @id references, so each is valid on its own.
// The links a post's Markdown/MDX body points readers to (sources, docs, repos, related posts),
// as absolute URLs without duplicates. Images, on-page anchors and links inside code are skipped.
export function significantLinks(body: string): string[] {
  const prose = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const hrefs = [
    ...prose.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^\s)>]+)/g),
    ...prose.matchAll(/\bhref=\{?["']([^"']+)["']/g),
  ].map((m) => m[1] ?? "");
  const links = hrefs
    .filter((href) => /^(https?:\/\/|\/(?!\/))/.test(href))
    .filter((href) => !/\.(png|jpe?g|gif|webp|avif|svg)([?#]|$)/i.test(href))
    .map((href) => (href.startsWith("/") ? absoluteUrl(href) : href));
  return [...new Set(links)];
}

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
  // Entities the post names beyond its tags (technologies, our open-source projects, …)
  mentions?: JsonLd[];
  // Absolute URLs of the key links in the post (see significantLinks)
  significantLinks?: string[];
}): JsonLd {
  const pageUrl = absoluteUrl(post.path);
  const modified = post.updated ?? post.date;
  const author = teamMembers.find((m) => m.name === siteData.author.name);
  const organization = {
    "@type": "Organization",
    "@id": organizationId,
    name: siteData.name,
    legalName: siteData.legalName,
    url: absoluteUrl("/"),
    logo: logoImageObject(post.logo),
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
  const image = imageObject(post.image, {
    caption: post.imageAlt,
    id: `${pageUrl}#primaryimage`,
    representativeOfPage: true,
    year: post.date.getUTCFullYear(),
  });
  const published = isoDateTime(post.date);
  const lastModified = isoDateTime(modified);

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
    datePublished: published,
    dateCreated: published,
    dateModified: lastModified,
    author: {
      ...personJsonLd(
        author ?? {
          name: siteData.author.name,
          jobTitle: "",
          sameAs: [siteData.footer.builtBy.href],
        },
      ),
      image: imageObject(post.authorImage, { caption: siteData.author.name }),
    },
    publisher: organization,
    copyrightHolder: { "@id": organizationId },
    copyrightYear: post.date.getUTCFullYear(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: post.title,
      description: post.description,
      inLanguage: "en",
      datePublished: published,
      dateModified: lastModified,
      primaryImageOfPage: { "@id": `${pageUrl}#primaryimage` },
      isPartOf: website,
      speakable,
      significantLink: nonEmpty(post.significantLinks),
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
    mentions: post.mentions?.length ? post.mentions : undefined,
    dependencies: post.dependencies.join(", "),
    proficiencyLevel: post.proficiencyLevel,
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingMinutes}M`,
    inLanguage: "en",
    isAccessibleForFree: true,
  };
}

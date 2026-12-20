// SEO helpers: absolute URLs, title/description builders and JSON-LD.
import { learnTags, type LearnTagName } from "@src/data/learnTagData";
import { learnTierIds, learnTiers } from "@src/data/learnTierData";
import { siteData } from "@src/data/siteData";
import { footerSocialLinks, telegramLink } from "@src/data/socialData";
import type { TeamMember, TeamOrganization } from "@src/data/teamData";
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

// A team member's Person @id: /team/#<name-slug>
function personId(name: string): string {
  return `${teamUrl}#${tagSlug(name)}`;
}

// A team member, with the same @id everywhere (team page and blog bylines). Carries the E-E-A-T
// signals search engines and AI assistants look for: role, expertise, education, credentials,
// affiliations and the external profiles that confirm who the person is.
export function personJsonLd(member: TeamMember): JsonLd {
  return {
    "@type": "Person",
    "@id": personId(member.name),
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

// ImageObject with its size, a name (the alt text) and the image license metadata Google Images
// shows: creator, creditText, copyrightNotice, license and acquireLicensePage. Every image on the
// site is a Hella Labs asset, so Hella Labs is the creator. Left out as redundant: contentUrl
// (= url), caption (= name), encodingFormat (the URL's extension), inLanguage (on the WebSite),
// copyrightHolder/copyrightYear (Google doesn't read them; copyrightNotice carries both).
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
  const year = options.year ?? new Date().getUTCFullYear();
  return {
    "@type": "ImageObject",
    "@id": options.id,
    url: image.url,
    width: image.width,
    height: image.height,
    name: options.caption,
    representativeOfPage: options.representativeOfPage,
    creator: organizationRef,
    creditText: siteData.name,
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

// TechArticle for a blog post. Nodes written out in full elsewhere are referenced by @id: the
// publisher (the Organization on every page), the website, and the author (whose full Person node
// is on /team/; name and url stay inline so the byline is valid on this page alone). The WebPage
// keeps only what the article doesn't already say: speakable, significantLink and the image.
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
  series?: { id: string; name: string; description: string; part: number };
  // Entities the post names beyond its tags (technologies, our open-source projects, …)
  mentions?: JsonLd[];
  // Absolute URLs of the key links in the post (see significantLinks)
  significantLinks?: string[];
}): JsonLd {
  const pageUrl = absoluteUrl(post.path);
  const modified = post.updated ?? post.date;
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
      "@type": "Person",
      "@id": personId(siteData.author.name),
      name: siteData.author.name,
      url: teamUrl,
    },
    publisher: organizationRef,
    copyrightHolder: organizationRef,
    copyrightYear: post.date.getUTCFullYear(),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      primaryImageOfPage: { "@id": `${pageUrl}#primaryimage` },
      isPartOf: websiteRef,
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
          publisher: organizationRef,
        }
      : websiteRef,
    ...(post.series ? { position: post.series.part } : {}),
    articleSection: post.tags[0] ?? "Blog",
    keywords: post.tags.join(", "),
    about: post.tags.map((name) => ({ "@type": "Thing", name })),
    mentions: post.mentions?.length ? post.mentions : undefined,
    dependencies: post.dependencies.join(", "),
    proficiencyLevel: post.proficiencyLevel,
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingMinutes}M`,
    isAccessibleForFree: true,
  };
}

// Learn section (/learn/, rendered by Starlight). The guides form a glossary: each guide defines one
// term (a DefinedTerm in the /learn/#terms DefinedTermSet) and teaches it through a LearningResource
// with one part per "Explain like I'm…" tier. The tags under a guide's title are DefinedTerms too,
// in a second set (/learn/#tags), with their tooltip blurb as the description.
const learnPath = "/learn/";
const learnTermSetId = `${absoluteUrl(learnPath)}#terms`;
const learnTagSetId = `${absoluteUrl(learnPath)}#tags`;

export interface LearnGuide {
  title: string;
  description: string;
  path: string;
}

// "Ether (ETH)" → name "Ether", alternateName "ETH"
function splitTermTitle(title: string): { name: string; alternateName?: string } {
  const match = /^(.+?)\s*\(([^)]+)\)$/.exec(title.trim());
  return match ? { name: match[1] ?? title, alternateName: match[2] } : { name: title.trim() };
}

// A guide's defining term, with the same @id on its own page and in the /learn/ term set
export function learnTermJsonLd(guide: LearnGuide): JsonLd {
  const pageUrl = absoluteUrl(guide.path);
  return {
    "@type": "DefinedTerm",
    "@id": `${pageUrl}#term`,
    ...splitTermTitle(guide.title),
    description: guide.description,
    url: pageUrl,
    termCode: guide.path.split("/").filter(Boolean).at(-1),
    inDefinedTermSet: { "@id": learnTermSetId },
  };
}

// A tag under a guide's title, defined by its tooltip blurb (src/data/learnTagData.ts)
export function learnTagTermJsonLd(tag: LearnTagName): JsonLd {
  return {
    "@type": "DefinedTerm",
    "@id": `${absoluteUrl(learnPath)}#tag-${tagSlug(tag)}`,
    name: tag,
    description: learnTags[tag].blurb,
    termCode: tagSlug(tag),
    inDefinedTermSet: { "@id": learnTagSetId },
  };
}

// The tags a guide's MDX body passes to <LearnTags tags={[…]} />, in order; unknown names are skipped
export function learnTagsIn(body: string): LearnTagName[] {
  const list = /<LearnTags\s+tags=\{\s*\[([^\]]*)\]\s*\}/.exec(body)?.[1] ?? "";
  const names = [...list.matchAll(/["']([^"']+)["']/g)].map((m) => m[1] ?? "");
  return names.filter((name): name is LearnTagName => Object.hasOwn(learnTags, name));
}

const learnCommon = {
  inLanguage: "en",
  isAccessibleForFree: true,
  publisher: organizationRef,
};

// One guide page: WebPage → DefinedTerm (mainEntity) ← LearningResource (teaches), one part per tier.
// `tiers` are the page's tier headings in order (simplest first), with their anchor slugs.
export function learnGuideJsonLd(
  guide: LearnGuide & {
    tags: LearnTagName[];
    tiers: { text: string; slug: string }[];
    dateModified?: Date;
  },
): JsonLd {
  const pageUrl = absoluteUrl(guide.path);
  const term = learnTermJsonLd(guide);
  const termRef = { "@id": term["@id"] };
  const tags = guide.tags.map(learnTagTermJsonLd);
  const dateModified = guide.dateModified && contentDate(guide.dateModified);
  const tiers = guide.tiers.slice(0, learnTierIds.length).map((heading, i) => {
    const tier = learnTiers[learnTierIds[i] ?? "kid"];
    return {
      "@type": "LearningResource",
      "@id": `${pageUrl}#${heading.slug}`,
      name: heading.text,
      url: `${pageUrl}#${heading.slug}`,
      position: i + 1,
      educationalLevel: tier.label,
      teaches: termRef,
    };
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        name: guide.title,
        description: guide.description,
        url: pageUrl,
        isPartOf: [{ "@id": `${absoluteUrl(learnPath)}#webpage` }, websiteRef],
        mainEntity: termRef,
        about: tags.length ? tags.map((t) => ({ "@id": t["@id"] })) : undefined,
        dateModified,
        ...learnCommon,
      },
      { ...term, subjectOf: { "@id": `${pageUrl}#learning-resource` } },
      {
        "@type": "LearningResource",
        "@id": `${pageUrl}#learning-resource`,
        name: guide.title,
        headline: clip(guide.title, 110),
        description: guide.description,
        url: pageUrl,
        mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
        teaches: termRef,
        about: nonEmpty(tags.map((t) => ({ "@id": t["@id"] }))),
        keywords: nonEmpty(guide.tags)?.join(", "),
        learningResourceType: "Explainer",
        educationalLevel: nonEmpty(tiers.map((t) => t.educationalLevel)),
        hasPart: nonEmpty(tiers),
        author: organizationRef,
        dateModified,
        ...learnCommon,
      },
      ...tags,
    ],
  };
}

// The /learn/ overview: a CollectionPage whose main entity is the term set (every guide's term),
// plus the set of tags the guides use
export function learnIndexJsonLd(page: {
  title: string;
  description: string;
  guides: LearnGuide[];
  dateModified?: Date;
}): JsonLd {
  const pageUrl = absoluteUrl(learnPath);
  const tagNames = Object.keys(learnTags) as LearnTagName[];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        name: page.title,
        description: page.description,
        url: pageUrl,
        isPartOf: websiteRef,
        about: { "@id": learnTermSetId },
        mainEntity: { "@id": learnTermSetId },
        hasPart: { "@id": learnTagSetId },
        dateModified: page.dateModified && contentDate(page.dateModified),
        ...learnCommon,
      },
      {
        "@type": "DefinedTermSet",
        "@id": learnTermSetId,
        name: `${siteData.name} Learn: Web3 glossary`,
        description: page.description,
        url: pageUrl,
        hasDefinedTerm: page.guides.map(learnTermJsonLd),
        ...learnCommon,
      },
      {
        "@type": "DefinedTermSet",
        "@id": learnTagSetId,
        name: `${siteData.name} Learn: topic tags`,
        description: "The tags that classify each Learn guide, with a one-line definition of each.",
        url: pageUrl,
        hasDefinedTerm: tagNames.map(learnTagTermJsonLd),
        ...learnCommon,
      },
    ],
  };
}

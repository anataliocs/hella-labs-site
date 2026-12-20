import { describe, expect, it } from "vitest";
import { siteData } from "@src/data/siteData";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  clip,
  contentDate,
  isoDateTime,
  itemListJsonLd,
  learnGuideJsonLd,
  learnIndexJsonLd,
  learnTagsIn,
  learnTagTermJsonLd,
  learnTermJsonLd,
  linkedProjectMentions,
  personJsonLd,
  significantLinks,
  softwareSourceCodeJsonLd,
  techArticleJsonLd,
  techMentions,
  webPageJsonLd,
  withBrand,
  withDateModified,
  withPrimaryImage,
  youTubeVideoJsonLd,
} from "@src/utils/seo";

const site = import.meta.env.SITE.replace(/\/$/, "");

describe("absoluteUrl", () => {
  it("prefixes the site and adds a trailing slash to pages", () => {
    expect(absoluteUrl("/team")).toBe(`${site}/team/`);
    expect(absoluteUrl("/feed.xml")).toBe(`${site}/feed.xml`);
  });
});

describe("clip", () => {
  it("collapses whitespace and leaves short text alone", () => {
    expect(clip("  hello \n  world  ")).toBe("hello world");
  });

  it("cuts at the last full word and adds an ellipsis", () => {
    const result = clip("one two three four five", 12);
    expect(result).toBe("one two…");
    expect(result.length).toBeLessThanOrEqual(12);
  });
});

describe("withBrand", () => {
  it("appends the site name", () => {
    expect(withBrand("Team")).toBe(`Team | ${siteData.name}`);
  });
});

describe("JSON-LD builders", () => {
  it("builds a WebPage with an absolute URL", () => {
    const ld = webPageJsonLd({ title: "Team", description: "d", path: "/team" });
    expect(ld).toMatchObject({ "@type": "WebPage", name: "Team", url: `${site}/team/` });
  });

  it("points voice assistants at the page's speakable sections", () => {
    const ld = webPageJsonLd({ title: "Team", description: "d", path: "/team" });
    expect(ld.speakable).toEqual({
      "@type": "SpeakableSpecification",
      cssSelector: ["[data-speakable]", "[data-prose] > p:first-of-type"],
    });
  });

  it("uses the given WebPage subtype and drops empty mentions", () => {
    const ld = webPageJsonLd({
      title: "Blog",
      description: "d",
      path: "/blog",
      type: "CollectionPage",
      mentions: [],
    });
    expect(ld).toMatchObject({ "@type": "CollectionPage", "@id": `${site}/blog/#webpage` });
    expect(ld.mentions).toBeUndefined();
  });

  it("lists items with absolute URLs, keeping external ones as is", () => {
    const ld = itemListJsonLd([
      { name: "A", url: "/a" },
      { name: "B", url: "https://example.com/b" },
    ]);
    expect(ld).toMatchObject({
      numberOfItems: 2,
      itemListElement: [
        { position: 1, url: `${site}/a/` },
        { position: 2, url: "https://example.com/b" },
      ],
    });
  });

  it("types languages as ComputerLanguage and tools as Thing in tech mentions", () => {
    expect(techMentions(["solidity", "foundry"])).toEqual([
      expect.objectContaining({ "@type": "ComputerLanguage", name: "Solidity" }),
      expect.objectContaining({
        "@type": "Thing",
        name: "Foundry",
        sameAs: "https://getfoundry.sh/",
      }),
    ]);
  });

  it("mentions only the projects a body links to", () => {
    const projects = [
      {
        id: "a",
        data: {
          title: "A",
          description: "d",
          github: "https://github.com/x/a",
          npm: "n",
          version: "1.0.0",
          license: "MIT",
        },
      },
      {
        id: "b",
        data: {
          title: "B",
          description: "d",
          github: "https://github.com/x/b",
          npm: "n",
          version: "1.0.0",
          license: "MIT",
        },
      },
    ];
    const ld = linkedProjectMentions("see https://github.com/x/b and more", projects);
    expect(ld).toEqual([
      expect.objectContaining({
        "@type": "SoftwareSourceCode",
        "@id": `${site}/open-source/b/#software`,
      }),
    ]);
  });

  it("builds a VideoObject with the fields Google requires", () => {
    const ld = youTubeVideoJsonLd({
      id: "abc",
      title: "T",
      description: "D",
      uploadDate: "2026-11-24T00:00:00+00:00",
      duration: "PT3M4S",
    });
    expect(ld).toMatchObject({
      "@type": "VideoObject",
      name: "T",
      uploadDate: "2026-11-24T00:00:00+00:00",
      duration: "PT3M4S",
      thumbnailUrl: ["https://i.ytimg.com/vi/abc/hqdefault.jpg"],
      embedUrl: "https://www.youtube-nocookie.com/embed/abc",
    });
  });

  it("numbers breadcrumb positions from 1", () => {
    const ld = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]);
    expect(ld.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${site}/blog/` },
    ]);
  });

  const img = { url: `${site}/img.jpg`, width: 1200, height: 630 };
  const articleInput = {
    title: "T",
    description: "D",
    path: "/post",
    image: img,
    imageAlt: "Alt",
    tags: ["Solidity", "Testing"],
    dependencies: ["Solidity", "Foundry"],
    proficiencyLevel: "Expert" as const,
    wordCount: 900,
    readingMinutes: 5,
  };

  it("builds a TechArticle and falls back to the publish date when there's no update", () => {
    const date = new Date("2025-08-05T00:00:00Z");
    const ld = techArticleJsonLd({ ...articleInput, date });
    expect(ld).toMatchObject({
      "@type": "TechArticle",
      datePublished: "2025-08-04T20:00:00-04:00",
      dateModified: "2025-08-04T20:00:00-04:00",
      keywords: "Solidity, Testing",
      dependencies: "Solidity, Foundry",
      proficiencyLevel: "Expert",
      wordCount: 900,
      timeRequired: "PT5M",
      image: {
        "@type": "ImageObject",
        "@id": `${site}/post/#primaryimage`,
        width: 1200,
        height: 630,
        name: "Alt",
        representativeOfPage: true,
        creditText: "Hella Labs",
        copyrightNotice: "© 2025 Hella Consulting",
        license: "https://creativecommons.org/licenses/by-nc/4.0/",
        acquireLicensePage: `${site}/contact/`,
      },
      author: { "@type": "Person", "@id": `${site}/team/#chris-anatalio`, name: "Chris Anatalio" },
      publisher: { "@id": `${site}/#organization` },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${site}/post/#webpage` },
      isPartOf: { "@id": `${site}/#website` },
    });
  });

  it("references nodes that are written out in full elsewhere instead of repeating them", () => {
    const ld = techArticleJsonLd({ ...articleInput, date: new Date("2025-08-05T00:00:00Z") });
    expect(Object.keys(ld.author as object).sort()).toEqual(["@id", "@type", "name", "url"]);
    expect(ld.publisher).toEqual({ "@id": `${site}/#organization` });
    expect(ld.mainEntityOfPage).not.toHaveProperty("name");
    expect(ld.mainEntityOfPage).toHaveProperty("isPartOf", { "@id": `${site}/#website` });
    expect(ld).not.toHaveProperty("inLanguage");
    for (const key of [
      "contentUrl",
      "caption",
      "encodingFormat",
      "inLanguage",
      "copyrightHolder",
    ]) {
      expect(ld.image).not.toHaveProperty(key);
    }
  });

  it("links the series as a CreativeWorkSeries with the part as position", () => {
    const ld = techArticleJsonLd({
      ...articleInput,
      date: new Date("2025-08-05T00:00:00Z"),
      series: { id: "s", name: "Series", description: "SD", part: 2 },
    });
    expect(ld).toMatchObject({
      isPartOf: { "@type": "CreativeWorkSeries", name: "Series" },
      position: 2,
    });
  });
});

describe("personJsonLd", () => {
  it("outputs E-E-A-T fields and drops empty ones", () => {
    const ld = personJsonLd({
      name: "Ada Lovelace",
      jobTitle: "Engineer",
      sameAs: ["https://github.com/ada"],
      knowsAbout: ["Solidity"],
      alumniOf: [
        { name: "Academy", url: "https://academy.example/", type: "EducationalOrganization" },
      ],
      worksFor: [{ name: "Acme", url: "https://acme.example/" }],
      hasCredential: [
        {
          name: "Graduate",
          category: "certificate",
          recognizedBy: { name: "Academy", url: "https://academy.example/" },
        },
      ],
    });
    expect(ld).toMatchObject({
      "@type": "Person",
      knowsAbout: ["Solidity"],
      alumniOf: [{ "@type": "EducationalOrganization", name: "Academy" }],
      worksFor: [{ "@id": `${site}/#organization` }, { "@type": "Organization", name: "Acme" }],
      hasCredential: [
        {
          "@type": "EducationalOccupationalCredential",
          credentialCategory: "certificate",
          recognizedBy: { name: "Academy" },
        },
      ],
    });
    expect(ld.memberOf).toBeUndefined();
  });
});

describe("significantLinks", () => {
  it("collects body links as absolute URLs, skipping images, anchors, code and duplicates", () => {
    const body = [
      "See [docs](https://book.getfoundry.sh/) and [part 1](/solidity-testing/).",
      "![diagram](/images/a.png) [jump](#setup) [docs again](https://book.getfoundry.sh/)",
      '<a href="https://github.com/hella-labs">repo</a>',
      '```html\n<a href="https://in-code.example/">x</a>\n```',
    ].join("\n");
    expect(significantLinks(body)).toEqual([
      "https://book.getfoundry.sh/",
      `${site}/solidity-testing/`,
      "https://github.com/hella-labs",
    ]);
  });
});

describe("isoDateTime", () => {
  it("writes an explicit offset in the site time zone, following daylight saving", () => {
    expect(isoDateTime(new Date("2025-08-05T06:29:35Z"))).toBe("2025-08-05T02:29:35-04:00");
    expect(isoDateTime(new Date("2025-01-15T12:00:00Z"))).toBe("2025-01-15T07:00:00-05:00");
  });

  it("writes +00:00 rather than Z for UTC", () => {
    expect(isoDateTime(new Date("2025-01-15T12:00:00Z"), "UTC")).toBe("2025-01-15T12:00:00+00:00");
  });
});

describe("withPrimaryImage", () => {
  const image = { url: `${site}/share.jpg`, width: 1200, height: 630 };

  it("adds the share image to a WebPage node", () => {
    const ld = withPrimaryImage(
      webPageJsonLd({ title: "Team", description: "d", path: "/team" }),
      image,
      "Team photo",
    );
    expect(ld.primaryImageOfPage).toMatchObject({
      "@type": "ImageObject",
      "@id": `${site}/team/#primaryimage`,
      name: "Team photo",
      representativeOfPage: true,
    });
  });

  it("leaves other nodes alone", () => {
    const crumbs = breadcrumbJsonLd([{ name: "Home", path: "/" }]);
    expect(withPrimaryImage(crumbs, image, "x")).toBe(crumbs);
  });
});

describe("contentDate", () => {
  it("keeps date-only frontmatter on its own day", () => {
    expect(contentDate(new Date("2026-11-24"))).toBe("2026-11-24");
  });

  it("writes real timestamps with the site offset", () => {
    expect(contentDate(new Date("2025-08-05T06:29:35Z"))).toBe("2025-08-05T02:29:35-04:00");
  });
});

describe("withDateModified", () => {
  const page = webPageJsonLd({ title: "Team", description: "d", path: "/team/" });

  it("adds dateModified to a WebPage node", () => {
    expect(withDateModified(page, new Date("2026-11-29")).dateModified).toBe("2026-11-29");
  });

  it("keeps a page's own dateModified, and skips other nodes or a missing date", () => {
    const dated = { ...page, dateModified: "2025-01-01" };
    expect(withDateModified(dated, new Date("2026-11-29"))).toBe(dated);
    expect(withDateModified(page, undefined)).toBe(page);
    const crumbs = breadcrumbJsonLd([{ name: "Home", path: "/" }]);
    expect(withDateModified(crumbs, new Date("2026-11-29"))).toBe(crumbs);
  });
});

describe("softwareSourceCodeJsonLd", () => {
  it("outputs the release version and an SPDX license URL", () => {
    const ld = softwareSourceCodeJsonLd({
      name: "Lib",
      description: "d",
      path: "/open-source/lib/",
      github: "https://github.com/x/lib",
      npm: "https://www.npmjs.com/package/lib",
      version: "1.2.3",
      license: "MIT",
    });
    expect(ld).toMatchObject({
      version: "1.2.3",
      license: "https://spdx.org/licenses/MIT.html",
    });
  });
});

describe("Learn JSON-LD", () => {
  const ether = {
    title: "Ether (ETH)",
    description: "What is ether?",
    path: "/learn/basics/ether/",
  };
  const etherUrl = `${site}/learn/basics/ether/`;

  it("finds the tags passed to <LearnTags>, skipping unknown names", () => {
    // language=TEXT (an MDX fixture, not code to type-check)
    const mdx = 'Intro text\n\n<LearnTags tags={["Digital Asset", \'Nope\', "Blockchain"]} />';
    expect(learnTagsIn(mdx)).toEqual(["Digital Asset", "Blockchain"]);
    expect(learnTagsIn("no tags here")).toEqual([]);
  });

  it("builds a DefinedTerm with the abbreviation as alternateName", () => {
    expect(learnTermJsonLd(ether)).toEqual({
      "@type": "DefinedTerm",
      "@id": `${etherUrl}#term`,
      name: "Ether",
      alternateName: "ETH",
      description: "What is ether?",
      url: etherUrl,
      termCode: "ether",
      inDefinedTermSet: { "@id": `${site}/learn/#terms` },
    });
  });

  it("defines a tag by its blurb, in the tag set", () => {
    const tag = learnTagTermJsonLd("Blockchain");
    expect(tag["@id"]).toBe(`${site}/learn/#tag-blockchain`);
    expect(tag.inDefinedTermSet).toEqual({ "@id": `${site}/learn/#tags` });
    expect(typeof tag.description).toBe("string");
  });

  it("links a guide's page, term, learning resource, tiers and tags", () => {
    const json = learnGuideJsonLd({
      ...ether,
      tags: ["Digital Asset"],
      tiers: [
        { text: "Explain like I'm 5", slug: "explain-like-im-5" },
        { text: "Explain like I'm 14", slug: "explain-like-im-14" },
      ],
      dateModified: new Date("2026-12-19T00:00:00Z"),
    });
    const graph = json["@graph"] as Record<string, unknown>[];
    const byId = (id: string) => graph.find((node) => node["@id"] === id);

    const page = byId(`${etherUrl}#webpage`);
    expect(page?.mainEntity).toEqual({ "@id": `${etherUrl}#term` });
    expect(page?.dateModified).toBe("2026-12-19");

    expect(byId(`${etherUrl}#term`)?.subjectOf).toEqual({
      "@id": `${etherUrl}#learning-resource`,
    });

    const resource = byId(`${etherUrl}#learning-resource`);
    expect(resource?.teaches).toEqual({ "@id": `${etherUrl}#term` });
    expect(resource?.educationalLevel).toEqual(["Kid", "Teen"]);
    expect(resource?.hasPart).toMatchObject([
      { url: `${etherUrl}#explain-like-im-5`, position: 1, educationalLevel: "Kid" },
      { url: `${etherUrl}#explain-like-im-14`, position: 2, educationalLevel: "Teen" },
    ]);

    expect(byId(`${site}/learn/#tag-digital-asset`)?.["@type"]).toBe("DefinedTerm");
  });

  it("lists every guide's term in the /learn/ DefinedTermSet", () => {
    const json = learnIndexJsonLd({ title: "Learn", description: "Guides", guides: [ether] });
    const graph = json["@graph"] as Record<string, unknown>[];
    const terms = graph.find((node) => node["@id"] === `${site}/learn/#terms`);
    expect(terms?.["@type"]).toBe("DefinedTermSet");
    expect(terms?.hasDefinedTerm).toEqual([learnTermJsonLd(ether)]);
    expect(graph[0]?.mainEntity).toEqual({ "@id": `${site}/learn/#terms` });
  });
});

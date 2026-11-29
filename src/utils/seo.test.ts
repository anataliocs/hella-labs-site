import { describe, expect, it } from "vitest";
import { siteData } from "@src/data/siteData";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  clip,
  techArticleJsonLd,
  webPageJsonLd,
  withBrand,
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
    authorImage: { url: `${site}/a.png`, width: 400, height: 400 },
    logo: { url: `${site}/logo.png`, width: 512, height: 512 },
  };

  it("builds a TechArticle and falls back to the publish date when there's no update", () => {
    const date = new Date("2025-08-05T00:00:00Z");
    const ld = techArticleJsonLd({ ...articleInput, date });
    expect(ld).toMatchObject({
      "@type": "TechArticle",
      datePublished: date.toISOString(),
      dateModified: date.toISOString(),
      keywords: "Solidity, Testing",
      dependencies: "Solidity, Foundry",
      proficiencyLevel: "Expert",
      wordCount: 900,
      timeRequired: "PT5M",
      image: { "@type": "ImageObject", width: 1200, height: 630, caption: "Alt" },
      author: { "@type": "Person", image: { "@type": "ImageObject" } },
      publisher: { "@type": "Organization", logo: { "@type": "ImageObject", width: 512 } },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${site}/post/` },
      isPartOf: { "@id": `${site}/#website` },
    });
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

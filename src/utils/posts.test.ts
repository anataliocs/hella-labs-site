import { describe, expect, it } from "vitest";
import { blogSeries, type SeriesId } from "@src/data/seriesData";
import { tagGradients } from "@src/data/tagColorsData";
import {
  formatDate,
  getAdjacentPosts,
  getAllSeries,
  getFeaturedPosts,
  getRelatedPosts,
  getSeriesPosts,
  seriesPartCount,
  getTags,
  groupByYearAndMonth,
  postPath,
  postsWithTag,
  readingTime,
  tagPath,
  upcomingPartLabel,
  type Post,
} from "@src/utils/posts";

// Just enough of a blog collection entry for the pure helpers
function post(id: string, date: string, tags: string[], extra: Partial<Post["data"]> = {}): Post {
  return {
    id,
    body: "",
    data: { date: new Date(date), tags, featured: false, ...extra },
  } as unknown as Post;
}

// Newest first, like getPosts()
const posts = [
  post("c", "2025-08-05T00:00:00Z", ["Solidity", "Testing"], { featured: true }),
  post("b", "2025-08-01T00:00:00Z", ["Testing"]),
  post("a", "2024-12-31T00:00:00Z", ["Web3"], { featured: true }),
];

describe("formatting", () => {
  it("formats dates like the Jekyll theme, in UTC", () => {
    expect(formatDate(new Date("2025-08-05T23:30:00Z"))).toBe("05 Aug, 2025");
  });

  it("builds post and tag paths", () => {
    expect(postPath(posts[0])).toBe("/c/");
    expect(tagPath("Smart Contracts")).toBe("/tags/smart-contracts/");
  });

  it("estimates reading time", () => {
    const words = (n: number) => ({ ...posts[0], body: "word ".repeat(n) }) as Post;
    expect(readingTime(words(100))).toBe("1 min read");
    expect(readingTime(words(900))).toBe("5 min read");
  });
});

describe("tags", () => {
  it("counts tags, sorts by name and assigns gradients in order", () => {
    expect(getTags(posts)).toEqual([
      { name: "Solidity", slug: "solidity", count: 1, gradient: tagGradients[0] },
      { name: "Testing", slug: "testing", count: 2, gradient: tagGradients[1] },
      { name: "Web3", slug: "web3", count: 1, gradient: tagGradients[2] },
    ]);
  });

  it("cycles through the palette when there are more tags than gradients", () => {
    const names = Array.from({ length: tagGradients.length + 1 }, (_, i) => `Tag ${i + 10}`);
    const tags = getTags([post("x", "2025-01-01T00:00:00Z", names)]);
    expect(tags.at(-1)?.gradient).toBe(tagGradients[0]);
  });

  it("filters posts by tag slug", () => {
    expect(postsWithTag(posts, "testing").map((p) => p.id)).toEqual(["c", "b"]);
  });
});

describe("post lists", () => {
  it("finds related posts by shared tags, excluding the post itself", () => {
    expect(getRelatedPosts(posts[1], posts).map((p) => p.id)).toEqual(["c"]);
  });

  it("returns featured posts except the excluded one", () => {
    expect(getFeaturedPosts(posts, "c").map((p) => p.id)).toEqual(["a"]);
  });

  it("finds newer and older neighbours", () => {
    const { newer, older } = getAdjacentPosts(posts[1], posts);
    expect(newer?.id).toBe("c");
    expect(older?.id).toBe("a");
  });

  describe("series", () => {
    const realTime: SeriesId = "real-time-onchain-data-nestjs";
    const other = "other" as SeriesId;
    // Newest first, like getPosts()
    const parts = [
      post("other-1", "2025-09-04T00:00:00Z", [], { series: { id: other, part: 1 } }),
      post("p2", "2025-09-02T00:00:00Z", [], { series: { id: realTime, part: 2 } }),
      post("p1", "2025-09-01T00:00:00Z", [], { series: { id: realTime, part: 1 } }),
      post("solo", "2025-08-01T00:00:00Z", []),
    ];

    it("lists a post's series in part order, and nothing outside a series", () => {
      expect(getSeriesPosts(parts[1], parts).map((p) => p.id)).toEqual(["p1", "p2"]);
      expect(getSeriesPosts(parts[3], parts)).toEqual([]);
    });

    it("groups every series, most recently updated first, with its data", () => {
      const all = getAllSeries(parts);
      expect(all.map((s) => [s.id, s.posts.map((p) => p.id)])).toEqual([
        [other, ["other-1"]],
        [realTime, ["p1", "p2"]],
      ]);
      expect(all[1].name).toBe(blogSeries[realTime].name);
    });

    it("counts a series' planned parts, or its published ones once they outnumber them", () => {
      expect(seriesPartCount(realTime, 4)).toBe(blogSeries[realTime].plannedParts);
      expect(seriesPartCount(realTime, 7)).toBe(7);
    });

    it("labels an upcoming part with its target month, or 'Coming soon' without one", () => {
      expect(upcomingPartLabel(realTime, 5)).toBe(`Coming ${blogSeries[realTime].upcoming[5]}`);
      expect(upcomingPartLabel(realTime, 99)).toBe("Coming soon");
    });
  });

  it("groups posts by year and month", () => {
    const groups = groupByYearAndMonth(posts);
    expect(groups.map((g) => [g.year, g.count])).toEqual([
      [2025, 2],
      [2024, 1],
    ]);
    expect(groups[0].months).toEqual([{ name: "August", posts: [posts[0], posts[1]] }]);
  });
});

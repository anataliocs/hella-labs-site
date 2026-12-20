import { describe, expect, it } from "vitest";
import {
  addGuideTooltips,
  firstSentence,
  guidePath,
  guidesForPost,
  guideTermSlugs,
  isLearnGuide,
  postsForGuide,
  sortGuides,
  splitTermTitle,
} from "@src/utils/learn";

const guide = (id: string, title: string, order = 0) => ({
  id: `learn/basics/${id}`,
  data: { title, sidebar: { order } },
});
const post = (id: string, tags: string[]) => ({ id, data: { tags } });

const ether = guide("ether", "Ether (ETH)", 4);
const ethereum = guide("ethereum", "Ethereum", 3);
const web3 = guide("web3", "Web3", 0);

describe("guide paths and terms", () => {
  it("builds the guide path and recognises guides", () => {
    expect(guidePath(ether)).toBe("/learn/basics/ether/");
    expect(isLearnGuide(ether)).toBe(true);
    expect(isLearnGuide({ id: "learn" })).toBe(false);
  });

  it("splits an abbreviation out of the title", () => {
    expect(splitTermTitle("Ether (ETH)")).toEqual({ name: "Ether", alternateName: "ETH" });
    expect(splitTermTitle("Web3")).toEqual({ name: "Web3" });
    expect(guideTermSlugs("Ether (ETH)")).toEqual(["ether", "eth"]);
  });

  it("takes the first sentence of a description", () => {
    expect(firstSentence("What is ETH? Explained plainly.")).toBe("What is ETH?");
    expect(firstSentence("No end")).toBe("No end");
  });

  it("sorts guides by sidebar order", () => {
    expect(sortGuides([ether, web3, ethereum]).map((g) => g.id)).toEqual([
      web3.id,
      ethereum.id,
      ether.id,
    ]);
  });
});

describe("guide ↔ post links", () => {
  const posts = [
    post("a", ["Ethereum", "Testing"]),
    post("b", ["CSS"]),
    post("c", ["web3"]),
    post("d", ["ETH"]),
  ];

  it("finds posts tagged with a guide's term or abbreviation, case-insensitively", () => {
    expect(postsForGuide(ethereum, posts).map((p) => p.id)).toEqual(["a"]);
    expect(postsForGuide(ether, posts).map((p) => p.id)).toEqual(["d"]);
    expect(postsForGuide(web3, posts).map((p) => p.id)).toEqual(["c"]);
  });

  it("caps the number of posts", () => {
    const many = Array.from({ length: 5 }, (_, i) => post(String(i), ["Ethereum"]));
    expect(postsForGuide(ethereum, many, 2)).toHaveLength(2);
  });

  it("finds the guides a post's tags define", () => {
    expect(guidesForPost(post("x", ["Ethereum", "Web3"]), [web3, ethereum, ether])).toEqual([
      web3,
      ethereum,
    ]);
    expect(guidesForPost(post("y", ["CSS"]), [web3])).toEqual([]);
  });
});

describe("addGuideTooltips", () => {
  const tooltips = new Map([
    [
      "/learn/basics/ether/",
      {
        title: "Ether (ETH)",
        summary: "Ethereum's own money & <fees>",
        from: "#d60067",
        to: "#8311c0",
      },
    ],
    [
      "/learn/basics/web3/",
      { title: "Web3", summary: "Own your stuff", from: "#ae00ee", to: "#4643ec" },
    ],
  ]);

  it("wraps plain guide links with a numbered tooltip: gradient term header, then the summary", () => {
    const html =
      '<p>Pay <a href="/learn/basics/ether/">fees</a> on <a href="/learn/basics/web3/">Web3</a></p>';
    expect(addGuideTooltips(html, tooltips)).toBe(
      '<p>Pay <span class="learn-term"><a href="/learn/basics/ether/" aria-describedby="learn-tip-1">fees</a>' +
        '<span id="learn-tip-1" role="tooltip" class="learn-term-tip" style="--tip-from: #d60067; --tip-to: #8311c0;">' +
        '<strong class="learn-term-title">Ether (ETH)</strong>' +
        '<span class="learn-term-text">Ethereum&#39;s own money &#38; &#60;fees&#62;</span></span></span>' +
        ' on <span class="learn-term"><a href="/learn/basics/web3/" aria-describedby="learn-tip-2">Web3</a>' +
        '<span id="learn-tip-2" role="tooltip" class="learn-term-tip" style="--tip-from: #ae00ee; --tip-to: #4643ec;">' +
        '<strong class="learn-term-title">Web3</strong>' +
        '<span class="learn-term-text">Own your stuff</span></span></span></p>',
    );
  });

  it("leaves other links, cards and guides without a tooltip alone", () => {
    const html = [
      '<a href="/videos/">Videos</a>',
      '<a href="/learn/basics/ethereum/">Ethereum</a>',
      '<a href="/learn/basics/ether/" class="card"><span>Ether</span></a>',
    ].join("");
    expect(addGuideTooltips(html, tooltips)).toBe(html);
  });
});

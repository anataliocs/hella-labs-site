// Learn section helpers (pure): guide paths and term names, guide link tooltips, and the guides a
// blog post links to: those whose term or abbreviation is one of the post's tags (tag "Ethereum" →
// the Ethereum guide).
import { tagSlug } from "@src/utils/text";

interface GuideLike {
  id: string;
  data: { title: string };
}

interface PostLike {
  data: { tags: string[] };
}

const LEARN_GUIDE_PREFIX = "learn/basics/";

export function guidePath(guide: { id: string }): string {
  return `/${guide.id}/`;
}

export function isLearnGuide(entry: { id: string }): boolean {
  return entry.id.startsWith(LEARN_GUIDE_PREFIX);
}

// "Ether (ETH)" → name "Ether", alternateName "ETH"
export function splitTermTitle(title: string): { name: string; alternateName?: string } {
  const match = /^(.+?)\s*\(([^)]+)\)$/.exec(title.trim());
  return match ? { name: match[1] ?? title, alternateName: match[2] } : { name: title.trim() };
}

// The tag slugs a guide answers to: its term and abbreviation ("Ether (ETH)" → ["ether", "eth"])
export function guideTermSlugs(title: string): string[] {
  const { name, alternateName } = splitTermTitle(title);
  return [name, alternateName].filter((t): t is string => Boolean(t)).map(tagSlug);
}

// The first sentence of a description, for a card's one-line blurb
export function firstSentence(text: string): string {
  return text.trim().split(/(?<=[.?!])\s+/)[0] ?? text;
}

// Guides whose term is one of the post's tags, in the order given
export function guidesForPost<G extends GuideLike>(post: PostLike, guides: G[]): G[] {
  const tags = new Set(post.data.tags.map(tagSlug));
  return guides.filter((g) => guideTermSlugs(g.data.title).some((slug) => tags.has(slug)));
}

// Guides in sidebar order
export function sortGuides<G extends { data: { sidebar: { order?: number } } }>(guides: G[]): G[] {
  return [...guides].sort((a, b) => (a.data.sidebar.order ?? 0) - (b.data.sidebar.order ?? 0));
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export interface GuideTooltip {
  // The guide's term, shown bold in the tooltip's gradient header
  title: string;
  summary: string;
  // Header gradient stops (white text on them must meet WCAG AA)
  from: string;
  to: string;
}

// Wraps each plain in-text link to a Learn guide (`<a href="/learn/basics/x/">text</a>`, as Markdown
// renders it) with a tooltip: the guide's term in a gradient header, then its summary, tied to the
// link by aria-describedby. Links with other attributes or markup inside (cards, the sidebar) are
// left alone, as are links to pages not in `tooltips`, which is keyed by the href as rendered.
export function addGuideTooltips(html: string, tooltips: Map<string, GuideTooltip>): string {
  let count = 0;
  return html.replace(
    /<a href="([^"]+)">([^<]+)<\/a>/g,
    (link: string, href: string, text: string) => {
      const tip = tooltips.get(href);
      if (!tip) return link;
      const id = `learn-tip-${++count}`;
      const colors = `--tip-from: ${escapeHtml(tip.from)}; --tip-to: ${escapeHtml(tip.to)};`;
      return (
        `<span class="learn-term" data-tooltip>` +
        `<a href="${href}" aria-describedby="${id}">${text}</a>` +
        `<span id="${id}" role="tooltip" class="learn-term-tip" style="${colors}">` +
        `<strong class="learn-term-title">${escapeHtml(tip.title)}</strong>` +
        `<span class="learn-term-text">${escapeHtml(tip.summary)}</span>` +
        `</span></span>`
      );
    },
  );
}

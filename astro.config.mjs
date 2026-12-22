// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import mdx from "@astrojs/mdx";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import { readFileSync } from "node:fs";
import { satteri } from "@astrojs/markdown-satteri";
import icon from "astro-icon";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import llmsIntegration from "astro-llms-md";
import { createLastmodResolver } from "./src/utils/sitemap";
import devContactApi from "./src/integrations/devContactApi";

const lastmodFor = createLastmodResolver();

// Strips comments and extra whitespace. The Mermaid theme CSS is inlined into astro-mermaid's
// loader script, which every page downloads, so its comments shouldn't ship.
const minifyCss = (/** @type {string} */ css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};:,>])\s*/g, "$1")
    .trim();

// https://astro.build/config
export default defineConfig({
  site: "https://hellalabs.dev",

  trailingSlash: "always",
  // Inline the CSS into each page's <head> so first paint doesn't wait on a render-blocking
  build: { format: "directory", inlineStylesheets: "always" },

  // Prefetch a page's HTML when its link is hovered/focused, so the click is served from cache.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },

  // Global image defaults so <Image>/<Picture> (including MDX images) share responsive breakpoints
  image: {
    breakpoints: [640, 828, 1080, 1280, 1600, 1920],
  },

  markdown: {
    // rawHtml lets MDX compile the <pre class="mermaid"> HTML node astro-mermaid emits (without it
    // the MDX build fails with "Cannot compile a `raw` node"). astro-mermaid extends this processor.
    processor: satteri({ features: { rawHtml: true } }),
    // Dual themes: light colors inline, dark colors as --shiki-dark vars (switched in style.css)
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      wrap: true,
    },
  },

  integrations: [
    // `astro dev` only: serves /api/contact with the worker code and a no-op email sender
    devContactApi(),
    // Font Awesome 6 (the Hella brand icon set). Every icon name used in the site must be listed
    // here, or it won't render.
    icon({
      include: {
        "fa6-solid": [
          "arrow-down",
          "arrow-left",
          "arrow-right",
          "arrow-up",
          "box-open",
          "building-columns",
          "book",
          "book-open",
          "calendar-check",
          "briefcase",
          "chart-line",
          "check",
          "chevron-down",
          "circle-check",
          "circle-info",
          "circle-exclamation",
          "clock",
          "code",
          "code-branch",
          "coins",
          "comment-dots",
          "credit-card",
          "cubes",
          "diagram-project",
          "download",
          "dollar-sign",
          "envelope",
          "file-lines",
          "file-contract",
          "desktop",
          "flask",
          "gamepad",
          "gauge-high",
          "gears",
          "globe",
          "graduation-cap",
          "grip",
          "hammer",
          "hand-holding-dollar",
          "handshake",
          "heart",
          "house",
          "id-badge",
          "laptop-code",
          "lightbulb",
          "list",
          "list-check",
          "location-dot",
          "lock",
          "marker",
          "maximize",
          "microchip",
          "mobile-screen",
          "moon",
          "network-wired",
          "pen-nib",
          "palette",
          "pen-to-square",
          "people-group",
          "play",
          "plug",
          "right-left",
          "robot",
          "rocket",
          "rotate",
          "scale-balanced",
          "rss",
          "shapes",
          "shield-halved",
          "sun",
          "terminal",
          "triangle-exclamation",
          "vault",
          "users",
          "users-gear",
          "user-tie",
          "wand-magic-sparkles",
          "wrench",
          "xmark",
          "bars",
        ],
        "fa6-brands": [
          "aws",
          "chrome",
          "css3-alt",
          "dev",
          "discord",
          "docker",
          "ethereum",
          "github",
          "golang",
          "hashnode",
          "html5",
          "java",
          "js",
          "linkedin",
          "linkedin-in",
          "linux",
          "medium",
          "node",
          "node-js",
          "npm",
          "python",
          "react",
          "rust",
          "space-awesome",
          "stack-overflow",
          "telegram",
          "x-twitter",
          "youtube",
        ],
        // Tech logos Font Awesome doesn't have (tech stack tiles, see src/data/techStackData.ts)
        "simple-icons": [
          "astro",
          "ethers",
          "graphql",
          "jest",
          "nestjs",
          "reactivex",
          "solana",
          "solidity",
          "substack",
          "tailwindcss",
          "typescript",
          "vitest",
        ],
      },
    }),
    // Renders ```mermaid code blocks client-side; must come before mdx(). The diagram theme follows
    // data-theme on <html> (kept in sync with the .dark class by MainLayout and ThemeToggle).
    // mermaid-theme.css layers the brand colors (site tokens) over it; the diagram container
    // itself is styled in style.css.
    mermaid({
      theme: "dark",
      autoTheme: true,
      mermaidConfig: {
        fontFamily: "var(--font-poppins), 'Helvetica Neue', Helvetica, Arial, sans-serif",
        themeCSS: minifyCss(
          readFileSync(new URL("./src/styles/mermaid-theme.css", import.meta.url), "utf8"),
        ),
      },
      // The loader script ships on every page: keep its console logging out of production
      enableLog: false,
    }),
    // Learn section (/learn/…) from the `docs` collection, with Starlight's own layout and sidebar.
    // Expressive Code is off so blog code blocks keep the site's Shiki styling, and the site's own
    // 404 page is kept. Must come before mdx().
    starlight({
      title: "Hella Labs Learn",
      description:
        "Ethereum and Web3 concepts explained at four levels, from a five-year-old to a CS grad.",
      logo: {
        light: "./src/assets/images/brand/hella-logo-4.jpg",
        dark: "./src/assets/images/brand/hella-logo-3.jpg",
        alt: "Hella Labs",
      },
      favicon: "/favicon-32x32.png",
      titleDelimiter: "|",
      disable404Route: true,
      expressiveCode: false,
      customCss: ["./src/styles/starlight.css"],
      components: {
        Head: "./src/components/starlight/Head.astro",
        SocialIcons: "./src/components/starlight/SocialIcons.astro",
        PageFrame: "./src/components/starlight/PageFrame.astro",
        SiteTitle: "./src/components/starlight/SiteTitle.astro",
        MarkdownContent: "./src/components/starlight/MarkdownContent.astro",
      },
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/hella-labs" },
        { icon: "youtube", label: "YouTube", href: "https://www.youtube.com/@hella-labs" },
      ],
      sidebar: [
        { label: "Overview", link: "/learn/" },
        { label: "Basics", items: [{ autogenerate: { directory: "learn/basics" } }] },
        { label: "Advanced", items: [{ label: "Videos", link: "/videos/" }] },
      ],
    }),
    mdx(),
    // Writes sitemap-index.xml + sitemap-0.xml at build. The 404 page is excluded.
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return (
          !pathname.startsWith("/404") &&
          pathname !== "/contact/thanks/" &&
          // Redirect to the newest post, not a page of its own
          pathname !== "/blog/latest/"
        );
      },
      serialize: (item) => ({ ...item, lastmod: lastmodFor(item.url)?.toISOString() }),
    }),
    llmsIntegration({
      name: "Hella Labs",
      description:
        "Hella Labs provides Web3-native fractional engineering, DevRel and consulting for Fintech, Blockchain and Web3 startups, and maintains open-source Ethereum test automation tools such as Foundry Anvil Testcontainers and WireMock Testcontainers for Node.js.",
      exclude: ["/404", "/contact/thanks", "/blog/latest"],
      titleSelector: "title",
      contentSelector: "main",
      excludeSelectors: ["form"],
      generateLlmsTxt: true,
      generateLlmsFullTxt: true,
      generateIndividualMd: true,
    }),
  ],

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Poppins",
      cssVariable: "--font-poppins",
      weights: ["400", "500", "600", "700"],
      styles: ["normal"],
    },
    {
      provider: fontProviders.google(),
      name: "Roboto Mono",
      cssVariable: "--font-roboto-mono",
      weights: ["400", "500", "700"],
      styles: ["normal", "italic"],
    },
    {
      provider: fontProviders.google(),
      name: "JetBrains Mono",
      cssVariable: "--font-jetbrains-mono",
      weights: ["600"],
      styles: ["normal"],
    },
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});

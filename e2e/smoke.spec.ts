// Smoke tests against the built site (see playwright.config.ts): key pages render without
// errors, and the core interactive bits (theme toggle, nav) work once Alpine has started.
import { expect, test, type Page } from "@playwright/test";

// `chrome: false` for bare pages (contact), which render without the site header and footer
const pages = [
  { path: "/", h1: /Hella Labs/ },
  { path: "/blog/", h1: /Blog/ },
  { path: "/web3-consultant-service-offerings/" },
  { path: "/contact/", chrome: false },
  { path: "/team/" },
  { path: "/open-source/" },
  { path: "/tags/" },
];

// Collects uncaught exceptions and console errors, so a broken script fails the test
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

for (const { path, h1, chrome = true } of pages) {
  test(`${path} renders`, async ({ page }) => {
    const errors = trackErrors(page);
    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/\S/);
    await expect(page.locator("h1")).toHaveCount(1);
    if (h1) await expect(page.locator("h1")).toHaveText(h1);
    await expect(page.getByRole("main")).toBeVisible();
    if (chrome) {
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeAttached();
    }
    expect(errors).toEqual([]);
  });
}

test("the newest post in the feed renders", async ({ page, request }) => {
  const feed = await (await request.get("/feed.xml")).text();
  const link = feed.match(/<item>.*?<link>([^<]+)<\/link>/s)?.[1];
  expect(link, "feed.xml has no items").toBeTruthy();

  const errors = trackErrors(page);
  const response = await page.goto(new URL(link!).pathname);
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveCount(1);
  // The post itself (related-post cards are <article>s too)
  await expect(page.locator("main article", { has: page.locator("h1") })).toBeVisible();
  expect(errors).toEqual([]);
});

test("unknown URLs get the 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist/");

  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("404");
});

test("theme toggle switches and remembers the theme", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const toggle = page.getByRole("button", { name: "Toggle dark mode" });

  // Dark is the default theme
  await expect(html).toHaveClass(/\bdark\b/);
  await toggle.click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await page.reload();
  await expect(html).not.toHaveClass(/\bdark\b/);
});

test("main nav reaches a services page", async ({ page, isMobile }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main menu" });

  if (isMobile) {
    // Burger menu, then expand the Services group and pick a service
    await page.getByRole("button", { name: "Open menu" }).click();
    await nav.getByRole("button", { name: "Services" }).click();
    await nav
      .getByRole("list", { name: "Services pages" })
      .getByRole("link", { name: "Web3 Tooling & SDKs" })
      .click();
    await expect(page).toHaveURL(/\/services\/web3-tooling-sdks\/$/);
  } else {
    await nav.getByRole("link", { name: "Services", exact: true }).click();
    await expect(page).toHaveURL(/\/web3-consultant-service-offerings\/$/);
  }
  await expect(page.locator("h1")).toHaveCount(1);
});

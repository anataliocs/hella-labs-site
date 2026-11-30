import { describe, expect, it } from "vitest";
import { getIcon, iconDataUri } from "@src/utils/icons";

describe("getIcon", () => {
  it("returns the body and size of an icon from any registered set", () => {
    const icon = getIcon("simple-icons:solana");
    expect(icon.body).toContain("<path");
    expect(icon.width).toBeGreaterThan(0);
    expect(icon.height).toBeGreaterThan(0);
  });

  it("throws on an unknown icon", () => {
    expect(() => getIcon("fa6-brands:not-a-real-icon")).toThrow(/Unknown icon/);
    expect(() => getIcon("nope:golang")).toThrow(/Unknown icon/);
  });
});

describe("iconDataUri", () => {
  it("encodes a standalone SVG", () => {
    const uri = iconDataUri("fa6-brands:golang");
    expect(uri).toMatch(/^data:image\/svg\+xml,/);
    const svg = decodeURIComponent(uri.slice("data:image/svg+xml,".length));
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 \d+ \d+">/);
  });
});

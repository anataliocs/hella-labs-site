// Raw Iconify icon data, for effects that need an icon's own SVG rather than astro-icon's
// <symbol> + <use> output (gradient fills, CSS masks)
import { icons as solid } from "@iconify-json/fa6-solid";
import { icons as brands } from "@iconify-json/fa6-brands";
import { icons as simple } from "@iconify-json/simple-icons";

interface IconSet {
  width?: number;
  height?: number;
  icons: Record<string, { body: string; width?: number; height?: number }>;
}

const sets: Record<string, IconSet> = {
  "fa6-solid": solid,
  "fa6-brands": brands,
  "simple-icons": simple,
};

export interface IconData {
  body: string;
  width: number;
  height: number;
}

// Look up an icon by its Iconify name (e.g. "fa6-brands:golang"); throws on an unknown name so a
// typo fails the build instead of rendering an empty box
export function getIcon(name: string): IconData {
  const [prefix = "", iconName = ""] = name.split(":");
  const set = sets[prefix];
  const icon = set?.icons[iconName];
  if (!set || !icon) throw new Error(`Unknown icon "${name}"`);
  return {
    body: icon.body,
    width: icon.width ?? set.width ?? 16,
    height: icon.height ?? set.height ?? 16,
  };
}

// The icon as a standalone SVG data URI, for use as a CSS mask-image
export function iconDataUri(name: string): string {
  const { body, width, height } = getIcon(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

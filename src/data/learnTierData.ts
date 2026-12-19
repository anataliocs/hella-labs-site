// "Explain like I'm…" tiers on Learn pages (src/components/learn/ExplainTier.astro), simplest
// first. Each gets its own icon and a brand gradient from the tag palette (tagColorsData.ts), so
// white text and icons on it meet WCAG AA. Icons must be listed in astro.config.mjs `include`.
export interface LearnTier {
  label: string;
  icon: string;
  from: string;
  to: string;
}

export const learnTiers = {
  // Golden hour → pink sky: warm and playful
  kid: { label: "Kid", icon: "fa6-solid:shapes", from: "#b45309", to: "#db2777" },
  // Secondary cyan → indigo
  teen: { label: "Teen", icon: "fa6-solid:gamepad", from: "#10808a", to: "#4338ca" },
  // Primary purple → dusk indigo
  adult: { label: "Tech-savvy", icon: "fa6-solid:laptop-code", from: "#ae00ee", to: "#4643ec" },
  // Signature neon pink → purple for the deepest tier
  grad: { label: "CS grad", icon: "fa6-solid:microchip", from: "#d60067", to: "#8311c0" },
} as const satisfies Record<string, LearnTier>;

export type LearnTierId = keyof typeof learnTiers;

export const learnTierIds = Object.keys(learnTiers) as LearnTierId[];

// The parts of every tier (src/components/learn/ExplainPoint.astro): what the thing is, why it
// matters, what it costs you (the honest trade-off), and the risk of the centralized alternative. `alternative` takes its question
// ("Why don't we just …?") from the page, since it differs per tier.
export interface LearnPoint {
  label: string;
  icon: string;
}

export const learnPoints = {
  what: { label: "What is it?", icon: "fa6-solid:lightbulb" },
  why: { label: "Why?", icon: "fa6-solid:shield-halved" },
  tradeoff: { label: "What's the catch?", icon: "fa6-solid:scale-balanced" },
  alternative: { label: "Why don't we just…?", icon: "fa6-solid:triangle-exclamation" },
} as const satisfies Record<string, LearnPoint>;

export type LearnPointId = keyof typeof learnPoints;

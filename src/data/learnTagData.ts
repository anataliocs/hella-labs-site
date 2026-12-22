// Tags shown under a Learn page's title (src/components/learn/LearnTags.astro): the short blurb its
// tooltip shows on hover or keyboard focus, and its own gradient. A page can only use a tag defined
// here. The pills are 90% opaque, so every stop keeps white text at WCAG AA (≥ 4.5:1) even when
// blended over the light theme's white page; check a new color that way before adding it.
export interface LearnTag {
  blurb: string;
  from: string;
  to: string;
}

export const learnTags = {
  Blockchain: {
    blurb: "A shared, append-only record that many independent computers keep in sync.",
    from: "#d60067",
    to: "#8311c0",
  },
  Composability: {
    blurb: "Pieces that snap together: apps built by plugging into each other's code and data.",
    from: "#1e3a8a",
    to: "#7e22ce",
  },
  Cryptography: {
    blurb: "Math that keeps secrets and proves who signed something, without trusting anyone.",
    from: "#115e59",
    to: "#1e40af",
  },
  Datastore: {
    blurb: "A place where data is stored and read back. A blockchain is one with no single owner.",
    from: "#0f6b73",
    to: "#4338ca",
  },
  "Decentralized Network": {
    blurb: "Many independent computers working together, with no one in charge.",
    from: "#7c3aed",
    to: "#be185d",
  },
  "Design Philosophy": {
    blurb: "A set of guiding ideas about how systems should be built, not one product.",
    from: "#ae00ee",
    to: "#4643ec",
  },
  "Digital Asset": {
    blurb: "Something of value that exists only as data and can be owned and transferred.",
    from: "#92400e",
    to: "#be185d",
  },
  "Digital Currency": {
    blurb: "Money that exists only in digital form, used to pay for things or store value.",
    from: "#065f46",
    to: "#0f6b73",
  },
  "Distributed Ledger": {
    blurb: "A record of transactions copied across many computers instead of one.",
    from: "#5b21b6",
    to: "#1d4ed8",
  },
  "Distributed Network": {
    blurb: "Computers spread across many places and owners, linked to share work.",
    from: "#155e75",
    to: "#1d4ed8",
  },
  Ecosystem: {
    blurb: "The apps, tools, companies and people that build on and around a platform.",
    from: "#166534",
    to: "#115e59",
  },
  "Fault Tolerance": {
    blurb: "The ability to keep working when some parts fail, crash or misbehave.",
    from: "#b91c1c",
    to: "#9d174d",
  },
  Fees: {
    blurb: "What you pay the network to process your transaction, priced by the work it takes.",
    from: "#9f1239",
    to: "#9a3412",
  },
  "Governing Principle": {
    blurb: "A core rule that shapes every other decision in a system's design.",
    from: "#be123c",
    to: "#a21caf",
  },
  Ideal: {
    blurb: "A goal to aim for. Real systems meet it to different degrees.",
    from: "#a21caf",
    to: "#4338ca",
  },
  Identity: {
    blurb: "Who you are online: the name or address apps recognize you by.",
    from: "#6d28d9",
    to: "#be185d",
  },
  "Key Management": {
    blurb: "Creating, storing and protecting the secret keys that control your accounts.",
    from: "#4c1d95",
    to: "#9f1239",
  },
  Infrastructure: {
    blurb: "The base layer other apps and services are built on top of.",
    from: "#334155",
    to: "#3730a3",
  },
  Interoperability: {
    blurb: "Different systems working together, so data and assets can move between them.",
    from: "#0f6b73",
    to: "#8311c0",
  },
  Programmability: {
    blurb: "Being able to run your own code and rules, not just use what's built in.",
    from: "#155e75",
    to: "#6d28d9",
  },
  "Shared Governance": {
    blurb: "Users and builders share decisions about how a system changes.",
    from: "#9a3412",
    to: "#7c3aed",
  },
  Payments: {
    blurb: "Sending money from one person to another, ideally fast, cheap and anywhere.",
    from: "#065f46",
    to: "#1e40af",
  },
  "Self-Custody": {
    blurb: "Holding your own keys and assets yourself, instead of trusting a company to hold them.",
    from: "#9d174d",
    to: "#1d4ed8",
  },
  Tokenization: {
    blurb:
      "Representing a real or digital asset as a token on a blockchain, so it can be held and traded.",
    from: "#854d0e",
    to: "#065f46",
  },
} as const satisfies Record<string, LearnTag>;

export type LearnTagName = keyof typeof learnTags;

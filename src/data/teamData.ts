// Team members as structured data: the Person nodes in the /team/ page's JSON-LD and the blog
// post author (E-E-A-T signals: expertise, education, credentials, affiliations). Keep in step
// with the profiles in src/content/pages/team.mdx, and only list what that page backs up.

// An organization linked to its official site so search engines can disambiguate it
export interface TeamOrganization {
  name: string;
  url: string;
  // schema.org type, e.g. "EducationalOrganization" (default "Organization")
  type?: string;
}

// A certificate, degree or other credential, output as an EducationalOccupationalCredential
interface TeamCredential {
  name: string;
  // e.g. "certificate", "degree"
  category: string;
  recognizedBy: TeamOrganization;
  url?: string;
}

export interface TeamMember {
  name: string;
  jobTitle: string;
  description?: string;
  // External profiles (LinkedIn, X, GitHub, …), output as Person `sameAs`
  sameAs: string[];
  // Topics the person is an expert in (Person `knowsAbout`)
  knowsAbout?: string[];
  // Schools, academies and former employers (Person `alumniOf`)
  alumniOf?: TeamOrganization[];
  // Employers besides Hella Labs, which is always included (Person `worksFor`)
  worksFor?: TeamOrganization[];
  // Communities and DAOs (Person `memberOf`)
  memberOf?: TeamOrganization[];
  hasCredential?: TeamCredential[];
}

const polkadotBlockchainAcademy: TeamOrganization = {
  name: "Polkadot Blockchain Academy",
  url: "https://polkadot.academy/",
  type: "EducationalOrganization",
};

const virginiaCommonwealthUniversity: TeamOrganization = {
  name: "Virginia Commonwealth University",
  url: "https://www.vcu.edu/",
  type: "CollegeOrUniversity",
};

export const teamMembers: TeamMember[] = [
  {
    name: "Chris Anatalio",
    jobTitle: "Senior Backend Blockchain Engineer & Developer Advocate",
    description:
      "Veteran distributed systems engineer with 12+ years of experience in cloud-native, containerized microservices and blockchain infrastructure.",
    sameAs: [
      "https://www.linkedin.com/in/anataliocs/",
      "https://github.com/anataliocs",
      "https://stackoverflow.com/users/555177/anataliocs",
      "https://medium.com/@anataliocs",
      "https://x.com/CAnatalio",
    ],
    knowsAbout: [
      "Blockchain infrastructure",
      "Ethereum",
      "Solidity",
      "Smart contract development",
      "Smart contract testing",
      "Polkadot",
      "Stellar",
      "Distributed systems",
      "Cloud-native architecture",
      "Microservices",
      "Service-oriented architecture",
      "Event-driven architecture",
      "Reactive programming",
      "Continuous integration and delivery",
      "DevOps",
      "Automated testing",
      "Developer tooling",
      "Developer relations",
    ],
    alumniOf: [
      virginiaCommonwealthUniversity,
      polkadotBlockchainAcademy,
      { name: "ConsenSys", url: "https://consensys.io/" },
      { name: "Stellar Development Foundation", url: "https://stellar.org/foundation" },
    ],
    worksFor: [{ name: "Uphold", url: "https://uphold.com/" }],
    memberOf: [{ name: "Developer DAO", url: "https://www.developerdao.com/" }],
    hasCredential: [
      {
        name: "Bachelor of Science in Computer Science",
        category: "degree",
        recognizedBy: virginiaCommonwealthUniversity,
      },
      {
        name: "Polkadot Blockchain Academy Graduate (Cohort 7, Bali)",
        category: "certificate",
        recognizedBy: polkadotBlockchainAcademy,
      },
      {
        name: "Blockchain Specialization (Coursera)",
        category: "certificate",
        recognizedBy: {
          name: "University at Buffalo",
          url: "https://www.buffalo.edu/",
          type: "CollegeOrUniversity",
        },
        url: "https://www.coursera.org/account/accomplishments/specialization/C3KPD4259F5D",
      },
      {
        name: "Become a Spring Developer (Learning Path)",
        category: "certificate",
        recognizedBy: { name: "LinkedIn Learning", url: "https://www.linkedin.com/learning/" },
        url: "https://www.linkedin.com/in/anataliocs/details/certifications/",
      },
    ],
  },
  {
    name: "Anna Lopatina",
    jobTitle: "Community Manager & Digital Marketing Specialist",
    description:
      "Web3 native and viral marketing specialist with expertise in building and engaging decentralized communities.",
    sameAs: [
      "https://www.linkedin.com/in/anna-lopatina-026bb0246/",
      "https://x.com/bllaazed",
      "https://github.com/AnnaLopatinaa",
    ],
    knowsAbout: [
      "Community building",
      "Social media strategy",
      "Viral marketing",
      "Web3 ecosystem development",
      "Content creation",
      "Brand management",
      "Discord community management",
      "Telegram community management",
    ],
  },
];

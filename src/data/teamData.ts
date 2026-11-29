// Team members as structured data: the Person nodes in the /team/ page's JSON-LD and the blog
// post author. Keep in step with the profiles in src/content/pages/team.mdx.
export interface TeamMember {
  name: string;
  jobTitle: string;
  // External profiles (LinkedIn, X, GitHub, …), output as Person `sameAs`
  sameAs: string[];
}

export const teamMembers: TeamMember[] = [
  {
    name: "Chris Anatalio",
    jobTitle: "Senior Backend Blockchain Engineer & Developer Advocate",
    sameAs: [
      "https://www.linkedin.com/in/anataliocs/",
      "https://twitter.com/canatalio",
      "https://github.com/anataliocs",
      "https://stackoverflow.com/users/555177/anataliocs",
      "https://medium.com/@anataliocs",
    ],
  },
  {
    name: "Anna Lopatina",
    jobTitle: "Community Manager & Digital Marketing Specialist",
    sameAs: [
      "https://www.linkedin.com/in/anna-lopatina-026bb0246/",
      "https://x.com/bllaazed",
      "https://github.com/AnnaLopatinaa",
    ],
  },
];

export interface Tool {
  name: string;
  /** what it does, in a few plain words */
  does: string;
  usedOn: string;
}

/** How many of the list are kinds of work. The rest are tools. */
export const EXPERTISE_COUNT = 8;

export const tools: Tool[] = [
  { name: "UI/UX design", does: "How a page looks and how it feels to use", usedOn: "all seven projects" },
  { name: "Website development", does: "Turns a design into a live site", usedOn: "Amal Global, God's Time, Vantage Point, Melon and Hayes Valley" },
  { name: "CMS architecture", does: "Sets up pages a team can edit", usedOn: "Amal Global, God's Time, Vantage Point and Hayes Valley" },
  { name: "Responsive design", does: "Makes a page fit any screen", usedOn: "all seven projects" },
  { name: "Product design", does: "Works out what an app should do", usedOn: "Pop and Split" },
  { name: "Brand design", does: "Gives a business its own look", usedOn: "God's Time" },
  { name: "Web animation", does: "Adds movement where it helps", usedOn: "Vantage Point and Melon" },
  { name: "SEO", does: "Gets a site found on Google", usedOn: "Amal Global" },
  { name: "Figma", does: "Where my designs start", usedOn: "God's Time, Pop, Split, Vantage Point, Melon and Hayes Valley" },
  { name: "Webflow", does: "Builds sites clients can run", usedOn: "Amal Global, God's Time, Vantage Point, Melon and Hayes Valley" },
  { name: "Webflow CMS", does: "Lets a team edit its own pages", usedOn: "Amal Global, God's Time, Vantage Point and Hayes Valley" },
  { name: "JavaScript", does: "Does what a template can't", usedOn: "Amal Global and Vantage Point" },
  { name: "HTML and CSS", does: "Builds and styles a page", usedOn: "Amal Global, Pop, Split and Vantage Point" },
  { name: "GSAP", does: "Makes a page move smoothly", usedOn: "Vantage Point" },
  { name: "Interactions", does: "Makes a page react to you", usedOn: "Amal Global, Vantage Point and Melon" },
  { name: "Custom forms", does: "Collects a visitor's details", usedOn: "Amal Global and Hayes Valley" },
  { name: "Next.js", does: "Runs my web apps", usedOn: "Pop and Split" },
  { name: "TypeScript", does: "Catches code mistakes early", usedOn: "Pop and Split" },
  { name: "Supabase", does: "Stores an app's data", usedOn: "Pop and Split" },
  { name: "Solidity", does: "Writes smart contracts", usedOn: "Pop and Split" },
  { name: "wagmi and viem", does: "Connects a wallet to an app", usedOn: "Pop and Split" },
  { name: "React", does: "Builds the screens of my web apps", usedOn: "Pop and Split" },
  { name: "WhatsApp", does: "Turns a chat into an order", usedOn: "God's Time" },
  { name: "Search Console", does: "Shows how people find a site", usedOn: "Amal Global" },
];

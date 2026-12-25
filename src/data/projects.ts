import type { StaticImageData } from "next/image";
import amalGlobal from "@/assets/work/amal-global.webp";
import godsTime from "@/assets/work/gods-time.webp";
import pop from "@/assets/work/pop.webp";
import split from "@/assets/work/split.webp";
import vantagePoint from "@/assets/work/vantage-point.webp";
import melon from "@/assets/work/melon.webp";
import hayesValley from "@/assets/work/hayes-valley.webp";

export type ProjectId = "amal-global" | "gods-time" | "pop" | "split" | "vantage-point" | "melon" | "hayes-valley";

export interface Project {
  id: ProjectId;
  name: string;
  /** the name on its block in the row */
  short: string;
  kind: string;
  image: StaticImageData;
  summary: string;
  role: string;
  tools: string[];
  brief: string;
  approach: string;
  results: string;
  highlights: string[];
  url: string;
  /** Set while the live site is down, so nobody is sent to an error page */
  siteDown?: boolean;
}

export const projects: Project[] = [
  {
    id: "amal-global",
    name: "Amal Global Investments",
    short: "Amal Global",
    kind: "Property, citizenship and study",
    image: amalGlobal,
    summary: "A website for a Canadian real estate and investment firm. People use it to find property abroad, compare citizenship and residency programmes, and choose a school in Canada.",
    role: "UI/UX Design, Website Development, CMS Architecture, SEO",
    tools: ["Webflow","Webflow CMS","Custom JavaScript","Google Search Console"],
    brief: "Amal Global helps people buy property in other countries, get citizenship or residency through investment, and study in Canada. That is a lot for one website. The goal was to make each service easy to find, its options easy to compare, and a call with the team easy to book.",
    approach: "I rebuilt the site from scratch and gave every property its own page, so the team can add or change one without touching the design. Then I built 22 guides, one for each citizenship and residency programme, and tables that compare them by cost, waiting time and visa-free travel. The newest part helps students choose from 31 partner schools across Canada.",
    results: "The new site went live in September 2026 and has kept growing. The residency guides, the comparison tables and the student section were all added after launch. Visitors can book a 30-minute video call right from the site.",
    highlights: ["84 Property Pages","22 Programme Guides","31 Partner Schools","Live Since September 2026"],
    url: "https://www.amalglobalinc.com",
  },
  {
    id: "gods-time",
    name: "God's Time Is The Best",
    short: "God's Time",
    kind: "Textile store",
    image: godsTime,
    summary: "A storefront for a traditional textile retailer, built mobile-first, with a WhatsApp sales flow so buyers can order the way they already shop.",
    role: "UI/UX Design, Website Development, Brand Design",
    tools: ["Figma","Webflow","WhatsApp"],
    brief: "The goal was to modernize a traditional textile retailer's brand through a professional digital storefront. The site needed to showcase high-quality fabrics and heritage patterns while making the catalog intuitive for both retail and wholesale buyers.",
    approach: "I built a grid-focused layout to highlight fabric textures and vibrant colors. Using a CMS, I organized the inventory into filterable categories (material, pattern, and occasion) and integrated high-res galleries to ensure a premium, tactile feel on screen.",
    results: "The site successfully expands the brand's reach beyond its physical location. By combining a clean, user-centric interface with fast performance, I delivered a responsive experience that makes browsing large collections effortless on any device.",
    highlights: ["WhatsApp Sales Integration","Mobile-First Design","4-Page Website Build","Zero to Online in 2 Weeks"],
    url: "https://gods-time-is-the-best-textile-stores.webflow.io",
  },
  {
    id: "pop",
    name: "Pop",
    short: "Pop",
    kind: "Social betting app",
    image: pop,
    summary: "Two friends stake USDC on a real outcome, an AI agent checks the result, and the contract pays the winner right away.",
    role: "Concept, UI/UX & Product Design",
    tools: ["Figma","Next.js","TypeScript","Solidity","wagmi / viem","Supabase","Arc Testnet"],
    brief: "The goal was to settle the small bets friends make and then never actually collect on. Two people pick a bet from a set of templates, both stake the same amount of USDC, and it locks. The tricky part was making it settle quickly and fairly without turning it into a prediction market, so the bet stays private between the two of you and resolves on its own.",
    approach: "I led the concept and the UI and UX. A mobile-first dark interface built around the single moment a bet settles, with a live card showing the stake, the source, and a countdown. I designed the full flow, then brought it to life with AI-assisted development. Under the hood, an AI agent pulls the result from one public source, posts a proposed winner on-chain, and opens a 3-hour window to challenge it. If anyone disputes, it falls back to both people confirming, and the contract can only ever pay one of the two people in the bet, never an arbitrary address.",
    results: "The payoff is watching the loser's stake land in the winner's wallet seconds after it settles. It works for the kind of private, one-on-one bet that prediction markets were never really built for, with no liquidity needed and very little trust required.",
    highlights: ["AI-Proposed Settlement","Trust-Minimized Contract","3-Hour Challenge Window","Live on Arc Testnet"],
    url: "https://pop-arc.vercel.app",
    siteDown: true,
  },
  {
    id: "split",
    name: "Split",
    short: "Split",
    kind: "DeFi savings app",
    image: split,
    summary: "Set up buckets for your goals, share one payment link, and every USDC payment splits across them the moment it lands. No manual transfers.",
    role: "Concept, UI/UX & Product Design",
    tools: ["Figma","Next.js","TypeScript","Solidity","wagmi / viem","RainbowKit","Supabase","Arc Testnet"],
    brief: "The goal was to make saving feel automatic. Most people save by manually moving money around or keeping a spreadsheet. With Split, you set up buckets for things like savings, bills, or a specific goal, share one payment link, and every USDC payment that lands gets divided across those buckets the moment it arrives.",
    approach: "I led the concept and the full UI and UX. A dark, clean interface with a live bucket preview, so the way a payment splits is obvious before you even connect a wallet. I made the product calls, the flows, the layout, and the visual system, then brought it to life with AI-assisted development on a Next.js and on-chain stack, so every incoming payment routes to your buckets by percentage and settles in under a second.",
    results: "The result is a savings tool that runs on its own. Money splits the moment it arrives, and there's a clean dashboard for managing your buckets, activity, and goals on both desktop and mobile.",
    highlights: ["On-Chain USDC Auto-Splitting","Wallet-Native UX","Sub-1s Routing on Arc","Live on Arc Testnet"],
    url: "https://split-arc.vercel.app",
    siteDown: true,
  },
  {
    id: "vantage-point",
    name: "Vantage Point",
    short: "Vantage Point",
    kind: "Cloud architecture firm",
    image: vantagePoint,
    summary: "A site for a cloud architecture firm, with custom metric tickers and a phased process reveal, made for technical buyers.",
    role: "UI/UX Design, Website Development, Custom Animations",
    tools: ["Figma","Webflow","Custom CSS","JavaScript","GSAP Animations"],
    brief: "The goal was to build a high-performance site for a cloud infrastructure firm targeting Series A to C startups. The design needed to bridge the gap between technical authority and elite-tier visual sophistication to stand out in a crowded SaaS market.",
    approach: "I developed a minimalist, high-contrast interface featuring a 'System Pulse' header and custom-coded metric tickers to simulate live infrastructure data. The site utilizes a CMS for scalable case studies and GSAP-driven interactions to ensure a fluid, developer-centric user experience.",
    results: "The final product positions the brand as a premium engineering authority. By combining immersive horizontal scrolls with a phased process reveal, I delivered a site that feels technically precise and is fully responsive.",
    highlights: ["Custom GSAP Animations","CMS-Driven Architecture","Mobile-First Responsive"],
    url: "https://vantage-point-665ec9.webflow.io",
  },
  {
    id: "melon",
    name: "Melon",
    short: "Melon",
    kind: "Digital bank",
    image: melon,
    summary: "A banking landing page that separates personal and business products clearly, with an FAQ that answers security worries up front.",
    role: "UI/UX Design, Website Development",
    tools: ["Figma","Webflow","Custom Interactions"],
    brief: "The objective was to design a comprehensive landing page for a digital banking platform. The site needed to communicate trust and transparency while showcasing a diverse suite of financial products, ranging from individual virtual accounts to business-facing POS solutions and Banking-as-a-Service (BaaS) APIs.",
    approach: "I built a clean, fintech-focused interface that uses clear information hierarchy to segment consumer and business offerings. I implemented custom-coded sections to highlight the 'Funds Transfer API' and integrated a robust FAQ system to address user security concerns, ensuring the technical complexity of the backend was matched by a user-friendly frontend.",
    results: "The build positions Melon as a reliable financial ecosystem. By focusing on transparency and adaptable UX, I delivered a site that drives sign-ups and inquiries while maintaining high performance across all devices.",
    highlights: ["Custom Interactions","Conversion-Focused Layout","Responsive Design","Brand Differentiation"],
    url: "https://melons-site.webflow.io",
  },
  {
    id: "hayes-valley",
    name: "Hayes Valley",
    short: "Hayes Valley",
    kind: "Interior design studio",
    image: hayesValley,
    summary: "An editorial site for a boutique studio, with a portfolio and team profiles the client updates on their own.",
    role: "UI/UX Design, Website Development, CMS Architecture",
    tools: ["Figma","Webflow","Webflow CMS","Custom Forms"],
    brief: "The goal was to create a digital presence for a high-end interior design studio that emphasizes 'timeless elegance'. The site needed to showcase a sophisticated portfolio while making the design process approachable and collaborative for residential clients.",
    approach: "I designed a clean, editorial-style layout using soft tones and ample whitespace to highlight the studio's aesthetic. I implemented a CMS-driven portfolio to showcase high-resolution project imagery and integrated a streamlined Team section to personalize the brand and build trust with potential clients.",
    results: "The final site delivers a seamless, high-end user experience that reflects the studio's attention to detail. By focusing on visual storytelling and clear calls to action, I created a professional platform that effectively converts visitors into design consultations.",
    highlights: ["CMS Collections","Dynamic Team Profiles","Custom Form Integration","Fully Client-Managed"],
    url: "https://hayessvalleyinteriordesign.webflow.io",
  },
];

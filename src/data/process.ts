export interface Step {
  title: string;
  text: string;
}

export const steps: Step[] = [
  {
    title: "Discovery & Strategy",
    text: "I start by asking who the site is for and what it needs to do. Then I map out the pages and how they fit together.",
  },
  {
    title: "UI/UX Design",
    text: "I design each page in Figma. Type and spacing guide people through it, and every site gets a look of its own.",
  },
  {
    title: "Development",
    text: "I build responsive sites that a team can update on its own, and add custom JavaScript, animations or integrations where they help.",
  },
  {
    title: "Testing & Launch",
    text: "I test on phones, tablets and laptops, fix what I find, then launch. I stay available for support afterwards.",
  },
];

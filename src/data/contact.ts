export type EnquiryKind = "hire" | "project";

interface Question {
  label: string;
  options: readonly string[];
}

export interface EnquiryForm {
  title: string;
  /** Both are optional: a visitor can send without picking an answer. */
  questions: readonly [Question, Question];
  /** The label of the text box */
  prompt: string;
}

/** What each form asks. The server checks every answer against the same lists. */
export const ENQUIRY_FORMS: Record<EnquiryKind, EnquiryForm> = {
  hire: {
    title: "Hire me",
    questions: [
      { label: "Where would I work?", options: ["Remote", "Hybrid", "On site"] },
      {
        label: "When would I start?",
        options: ["Within 2 weeks", "In 3 to 4 weeks", "Later", "Not sure yet"],
      },
    ],
    prompt: "Tell me about the role and company",
  },
  project: {
    title: "Start a project",
    questions: [
      { label: "What do you need?", options: ["New website", "Redesign", "Build my design"] },
      {
        label: "When should it go live?",
        options: ["Within a month", "In 2 to 3 months", "Later", "Not sure yet"],
      },
    ],
    prompt: "Tell me about the project",
  },
};

export const ENQUIRY_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 200 },
  message: { min: 10, max: 5000 },
} as const;

/** A browser lets "ada@gmail" through, so both the form and the server ask for the dot as well. */
export const EMAIL_PATTERN = String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`;

export const EMAIL = "maleektaiwo164@gmail.com";

export const CONTACT_LINKS = [
  { label: "Email", href: `mailto:${EMAIL}` },
  { label: "WhatsApp", href: "https://wa.me/2348061191638" },
  { label: "X", href: "https://x.com/_MasterMal" },
  { label: "GitHub", href: "https://github.com/MaleekT" },
] as const;

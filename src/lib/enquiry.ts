import { EMAIL_PATTERN, ENQUIRY_FORMS, ENQUIRY_LIMITS, type EnquiryKind } from "@/data/contact";

export interface Enquiry {
  kind: EnquiryKind;
  name: string;
  email: string;
  message: string;
  /** Only the questions that were answered, in the words of the form */
  answers: { question: string; answer: string }[];
}

const EMAIL_SHAPE = new RegExp(`^${EMAIL_PATTERN}$`);

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const within = (value: string, { min = 1, max }: { min?: number; max: number }) =>
  value.length >= min && value.length <= max;

/** Turns what arrived into an enquiry, or null when any of it is not something the form could have sent. */
export function readEnquiry(body: Record<string, unknown>): Enquiry | null {
  const { kind } = body;
  if (kind !== "hire" && kind !== "project") return null;

  const name = text(body.name).replace(/\s+/g, " ");
  const email = text(body.email);
  const message = text(body.message);
  if (
    !within(name, ENQUIRY_LIMITS.name) ||
    !within(email, ENQUIRY_LIMITS.email) ||
    !EMAIL_SHAPE.test(email) ||
    !within(message, ENQUIRY_LIMITS.message)
  ) {
    return null;
  }

  const given: unknown[] = Array.isArray(body.answers) ? body.answers : [];
  const answers: Enquiry["answers"] = [];
  for (const [i, { label, options }] of ENQUIRY_FORMS[kind].questions.entries()) {
    const answer = given[i] ?? null;
    if (answer === null) continue;
    if (typeof answer !== "string" || !options.includes(answer)) return null;
    answers.push({ question: label, answer });
  }
  return { kind, name, email, message, answers };
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** The email it becomes, as plain text and as HTML. */
export function writeEmail({ kind, name, email, message, answers }: Enquiry) {
  const rows: [string, string][] = [
    ["Name", name],
    ["Email", email],
    ...answers.map(({ question, answer }): [string, string] => [question, answer]),
  ];
  return {
    subject: `${ENQUIRY_FORMS[kind].title}: ${name}`,
    text: `${rows.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\n${message}`,
    html: [
      ...rows.map(
        ([label, value]) => `<p><strong>${escapeHtml(label)}</strong> ${escapeHtml(value)}</p>`,
      ),
      `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    ].join(""),
  };
}

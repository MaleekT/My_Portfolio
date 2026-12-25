import { EMAIL } from "@/data/contact";
import { readEnquiry, writeEmail } from "@/lib/enquiry";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_URL = "https://api.resend.com/emails";
const TIMEOUT = 10_000;
/** The longest message in the widest alphabet, with room for the rest. */
const MAX_BODY = 40_000;

// Free Resend tier sends from this shared address; replies route to the visitor.
const MAIL_FROM = "Portfolio Contact <onboarding@resend.dev>";

/** The two keys, kept as secrets in the Cloudflare dashboard. */
interface Env {
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
}

const refuse = (status: number, error: string) =>
  Response.json({ success: false, error }, { status });

async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get("content-length")) > MAX_BODY) return null;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return null;
    const body: unknown = JSON.parse(raw);
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** POST /api/contact: the only part of the site that runs on a server. Cloudflare Pages finds it by its path. */
export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  const { TURNSTILE_SECRET_KEY: secret, RESEND_API_KEY: resendKey } = env;
  if (!secret || !resendKey) {
    console.error("The contact form needs TURNSTILE_SECRET_KEY and RESEND_API_KEY");
    return refuse(500, "Server is not configured for contact form.");
  }

  const body = await readBody(request);
  if (!body) return refuse(400, "Invalid request.");

  // Honeypot: a filled botcheck means a bot; pretend success and drop it.
  if (body.botcheck) return Response.json({ success: true });

  const enquiry = readEnquiry(body);
  const { token } = body;
  if (!enquiry || typeof token !== "string" || !token) return refuse(400, "Invalid form input.");

  try {
    // 1. Verify the Turnstile token with Cloudflare (secret stays server-side).
    const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const verify = (await verifyRes.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!verify.success) {
      console.error("Turnstile refused a token:", verify["error-codes"]);
      return refuse(403, "Captcha verification failed.");
    }

    // 2. Send the email via Resend (real server API, no browser challenge).
    const sendRes = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [EMAIL],
        reply_to: enquiry.email,
        ...writeEmail(enquiry),
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!sendRes.ok) {
      console.error(`Resend send failed [${sendRes.status}]:`, await sendRes.text());
      return refuse(502, "Delivery failed. Please try again.");
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error("contact route error:", error);
    return refuse(500, "Something went wrong. Please try again.");
  }
}

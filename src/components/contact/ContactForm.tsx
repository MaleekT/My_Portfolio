"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type Ref,
} from "react";
import {
  CONTACT_LINKS,
  EMAIL,
  EMAIL_PATTERN,
  ENQUIRY_FORMS,
  ENQUIRY_LIMITS,
  type EnquiryKind,
} from "@/data/contact";
import { SpamCheck } from "./turnstile";
import styles from "./ContactForm.module.css";

type Status = "idle" | "sending" | "sent" | "refused" | "stopped" | "blocked" | "failed";

const NOTE: Record<Status, string> = {
  idle: "",
  sending: "Sending your message",
  sent: "Sent. I will reply to your email.",
  refused: "Please check your name, email and message.",
  stopped: "That was not sent yet. Press Send message again.",
  blocked: "The spam check did not load. Please use the email link.",
  failed: "That did not send. Try again, or use the email link.",
};

const ASKING = "Tick the box and it will send";

type Answers = [string | null, string | null];

/** A desktop browser with no mail app does nothing on a mailto link, so there it opens Gmail. Phones keep their own mail app. */
function openEmail(event: MouseEvent<HTMLAnchorElement>) {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  event.preventDefault();
  const compose = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}`;
  window.open(compose, "_blank", "noopener,noreferrer");
}

interface ContactFormProps {
  ref: Ref<HTMLFormElement>;
  id: string;
  kind: EnquiryKind;
  /** clicked or being filled in, so the spam check can get to work */
  held: boolean;
  /** what the form stands on, for the spam check's own colours */
  tone: "light" | "dark";
  className: string;
  onUse: () => void;
}

export function ContactForm({ ref, id, kind, held, tone, className, onUse }: ContactFormProps) {
  const form = ENQUIRY_FORMS[kind];
  const field = useId();
  const [answers, setAnswers] = useState<Answers>([null, null]);
  const [status, setStatus] = useState<Status>("idle");
  /** the spam check wants a click, so it needs room */
  const [asking, setAsking] = useState(false);
  const checkRef = useRef<HTMLDivElement>(null);
  const check = useRef<SpamCheck | null>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);

  const busy = status === "sending";

  useEffect(() => {
    if (!held || !checkRef.current) return;
    const spamCheck = new SpamCheck(checkRef.current, tone, setAsking);
    check.current = spamCheck;
    return () => {
      spamCheck.destroy();
      check.current = null;
    };
  }, [held, tone]);

  // On a phone what happens next can land just below the screen.
  useEffect(() => {
    if (status === "idle") return;
    const next = busy && asking ? checkRef : noteRef;
    next.current?.scrollIntoView({ block: "nearest" });
  }, [status, busy, asking]);

  const answer = (question: 0 | 1, option: string) => {
    onUse();
    setAnswers((now) => {
      const next: Answers = [...now];
      next[question] = now[question] === option ? null : option;
      return next;
    });
  };

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const target = event.currentTarget;
    const { current: spamCheck } = check;
    if (!spamCheck) {
      setStatus("stopped");
      return;
    }

    setStatus("sending");
    let token: string;
    try {
      token = await spamCheck.getToken();
    } catch {
      // Closing the form, or changing the light, stops the check that was running.
      setStatus(check.current === spamCheck ? "blocked" : "stopped");
      return;
    }
    // Read now and not when Send was pressed, because the check may have taken a while.
    const data = new FormData(target);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          answers: form.questions.map((_, i) => data.get(`answer-${i}`) || null),
          token,
          botcheck: data.get("botcheck") !== null,
        }),
      });
      if (response.ok) {
        target.reset();
        setAnswers([null, null]);
      }
      setStatus(response.ok ? "sent" : response.status === 400 ? "refused" : "failed");
    } catch {
      setStatus("failed");
    }
    spamCheck.reset();
  };

  return (
    <form
      ref={ref}
      id={id}
      aria-label={form.title}
      className={`${styles.form} ${className}`}
      data-asking={asking || undefined}
      onSubmit={send}
      onInput={() => {
        if (!busy) setStatus("idle");
      }}
      onFocus={onUse}
      onPointerDown={onUse} // Safari does not focus a button that is clicked
    >
      <div className={styles.pair}>
        <div>
          <label htmlFor={`${field}-name`}>Name</label>
          <input
            id={`${field}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={ENQUIRY_LIMITS.name.min}
            maxLength={ENQUIRY_LIMITS.name.max}
          />
        </div>
        <div>
          <label htmlFor={`${field}-email`}>Email</label>
          <input
            id={`${field}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            pattern={EMAIL_PATTERN}
            title="An email like name@example.com"
            maxLength={ENQUIRY_LIMITS.email.max}
          />
        </div>
      </div>

      {form.questions.map(({ label, options }, i) => (
        <div key={label} role="group" aria-labelledby={`${field}-question-${i}`}>
          <span id={`${field}-question-${i}`} className={styles.label}>
            {label}
          </span>
          <div className={styles.options}>
            {options.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={answers[i] === option}
                onClick={() => answer(i as 0 | 1, option)}
              >
                {option}
              </button>
            ))}
          </div>
          <input type="hidden" name={`answer-${i}`} value={answers[i] ?? ""} />
        </div>
      ))}

      <div>
        <label htmlFor={`${field}-message`}>{form.prompt}</label>
        <textarea
          id={`${field}-message`}
          name="message"
          required
          minLength={ENQUIRY_LIMITS.message.min}
          maxLength={ENQUIRY_LIMITS.message.max}
        />
      </div>

      {/* Hidden from people. Whatever ticks it is a bot, and the server drops the message. */}
      <input type="checkbox" name="botcheck" tabIndex={-1} aria-hidden="true" hidden />

      <div className={styles.last}>
        <button type="submit" className={styles.send} aria-disabled={busy}>
          Send message
        </button>
        <p ref={noteRef} role="status" className={styles.note}>
          {busy && asking ? ASKING : NOTE[status]}
        </p>
      </div>
      <div ref={checkRef} className={styles.check} />

      <ul className={styles.links}>
        {CONTACT_LINKS.map(({ label, href }) => (
          <li key={label}>
            <a
              href={href}
              {...(href.startsWith("mailto:")
                ? { onClick: openEmail }
                : { target: "_blank", rel: "noopener noreferrer" })}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </form>
  );
}

/**
 * Outbound email for password resets.
 *
 * The transport is chosen with env vars so the store can run without any
 * provider in development and with a real one in production:
 *
 *   MAIL_TRANSPORT=resend   -> RESEND_API_KEY + MAIL_FROM (HTTP API, no extra dependency)
 *   MAIL_TRANSPORT=console  -> prints the message to the server log (development only)
 *   MAIL_TRANSPORT=none     -> sends nothing, logs that it was skipped
 *
 * With MAIL_TRANSPORT unset: "resend" when RESEND_API_KEY is present,
 * otherwise "console".
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export type MailTransport = "resend" | "console" | "none";

export interface MailOutcome {
  transport: MailTransport;
  delivered: boolean;
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_FROM = "E-Store <onboarding@resend.dev>";

export function mailTransport(): MailTransport {
  const configured = (process.env.MAIL_TRANSPORT ?? "").trim().toLowerCase();

  if (configured === "resend" || configured === "console" || configured === "none") {
    return configured;
  }

  return (process.env.RESEND_API_KEY ?? "").trim() === "" ? "console" : "resend";
}

function fromAddress(): string {
  const configured = (process.env.MAIL_FROM ?? "").trim();

  return configured === "" ? DEFAULT_FROM : configured;
}

type Sender = (message: MailMessage) => Promise<MailOutcome>;

async function sendWithResend(message: MailMessage): Promise<MailOutcome> {
  const apiKey = (process.env.RESEND_API_KEY ?? "").trim();

  if (apiKey === "") {
    throw new Error("RESEND_API_KEY is not set, so the email was not sent");
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress(),
      to: [message.to],
      subject: message.subject,
      text: message.text,
      html: message.html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();

    throw new Error(`Resend rejected the email (${response.status}): ${detail}`);
  }

  return { transport: "resend", delivered: true };
}

function sendWithConsole(message: MailMessage): MailOutcome {
  if (process.env.NODE_ENV === "production") {
    // Never print a reset link into production logs.
    console.warn(
      `[mail] MAIL_TRANSPORT=console in production, so the email to ${message.to} was suppressed.`
    );

    return { transport: "console", delivered: false };
  }

  console.info(
    `[mail] To: ${message.to}\n[mail] Subject: ${message.subject}\n${message.text}`
  );

  return { transport: "console", delivered: true };
}

let senderOverride: Sender | null = null;
const sentMessages: MailMessage[] = [];

/** Test seam: capture messages instead of sending them. */
export function setMailSenderForTests(next: Sender | null): void {
  senderOverride = next;
}

/** Test helper: everything handed to the mailer since the last clear. */
export function sentMail(): MailMessage[] {
  return [...sentMessages];
}

export function clearSentMail(): void {
  sentMessages.length = 0;
}

export async function sendMail(message: MailMessage): Promise<MailOutcome> {
  sentMessages.push(message);

  if (senderOverride) {
    return senderOverride(message);
  }

  const transport = mailTransport();

  if (transport === "none") {
    console.warn(`[mail] MAIL_TRANSPORT=none, so the email to ${message.to} was skipped.`);

    return { transport, delivered: false };
  }

  if (transport === "resend") {
    return sendWithResend(message);
  }

  return sendWithConsole(message);
}

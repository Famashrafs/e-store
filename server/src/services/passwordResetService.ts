import { createHash, randomBytes } from "node:crypto";
import { HttpError } from "../lib/errors";
import { rateLimit } from "../lib/rateLimit";
import { resetTokenRepository } from "../models/resetTokenModel";
import { sessionRepository } from "../models/sessionModel";
import { userRepository } from "../models/userModel";
import { hashPassword } from "./password";
import { sendMail } from "./mailer";

/** How long a reset link stays usable. */
export const RESET_TTL_MINUTES = 60;
const RESET_TTL_MS = RESET_TTL_MINUTES * 60 * 1000;

const REQUESTS_PER_EMAIL = 3;
const REQUESTS_PER_ADDRESS = 10;
const RESET_SUBMITS_PER_ADDRESS = 10;
const WINDOW_MS = 60 * 60 * 1000;

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function appOrigin(): string {
  const configured = (process.env.APP_ORIGIN ?? "").trim();

  return (configured === "" ? "http://localhost:5199" : configured).replace(
    /\/+$/,
    ""
  );
}

function resetEmail(name: string, link: string): {
  subject: string;
  text: string;
  html: string;
} {
  const greeting = name.trim() === "" ? "Hi," : `Hi ${name.trim()},`;
  const minutes = RESET_TTL_MINUTES;

  return {
    subject: "Reset your E-Store password",
    text: [
      greeting,
      "",
      `Use this link to set a new password. It works once and expires in ${minutes} minutes.`,
      "",
      link,
      "",
      "If you did not ask for this, you can ignore this email; your password stays the same.",
    ].join("\n"),
    html: [
      `<p>${greeting}</p>`,
      `<p>Use this link to set a new password. It works once and expires in ${minutes} minutes.</p>`,
      `<p><a href="${link}">Set a new password</a></p>`,
      `<p style="color:#5b6472">If you did not ask for this, you can ignore this email; your password stays the same.</p>`,
    ].join(""),
  };
}

/**
 * Starts a reset. The caller answers the same way whether or not the address
 * has an account, so this cannot be used to find out who is registered.
 */
export async function requestPasswordReset(input: {
  email: string;
  address: string;
}): Promise<void> {
  const perEmail = rateLimit(
    `reset:email:${input.email}`,
    REQUESTS_PER_EMAIL,
    WINDOW_MS
  );

  if (!perEmail.allowed) {
    throw new HttpError(429, {
      error: "Too many reset requests for this email. Try again later.",
    });
  }

  const perAddress = rateLimit(
    `reset:address:${input.address}`,
    REQUESTS_PER_ADDRESS,
    WINDOW_MS
  );

  if (!perAddress.allowed) {
    throw new HttpError(429, {
      error: "Too many reset requests. Try again later.",
    });
  }

  const user = await userRepository.findByEmail(input.email);

  if (!user) {
    return;
  }

  await resetTokenRepository.deleteAllForUser(user.id);

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);

  await resetTokenRepository.create({
    tokenHash: hashResetToken(token),
    userId: user.id,
    expiresAt,
  });

  const link = `${appOrigin()}/reset-password?token=${token}`;
  const message = resetEmail(user.name, link);

  await sendMail({ to: user.email, ...message });
}

export async function isResetTokenUsable(token: string): Promise<boolean> {
  if (token.trim() === "") {
    return false;
  }

  const record = await resetTokenRepository.findValidByHash(hashResetToken(token));

  return record !== null;
}

/** Sets a new password and signs the account out everywhere else. */
export async function resetPassword(input: {
  token: string;
  password: string;
  address: string;
}): Promise<void> {
  const perAddress = rateLimit(
    `reset:submit:${input.address}`,
    RESET_SUBMITS_PER_ADDRESS,
    WINDOW_MS
  );

  if (!perAddress.allowed) {
    throw new HttpError(429, {
      error: "Too many attempts. Try again later.",
    });
  }

  const record = await resetTokenRepository.consume(hashResetToken(input.token));

  if (!record) {
    throw new HttpError(400, {
      error: "This reset link is invalid, used or expired. Request a new one.",
      fields: [{ field: "token", message: "This reset link has expired" }],
    });
  }

  const passwordHash = await hashPassword(input.password);

  await userRepository.setPasswordHash(record.userId, passwordHash);
  await sessionRepository.deleteAllForUser(record.userId);
  await resetTokenRepository.deleteAllForUser(record.userId);
}

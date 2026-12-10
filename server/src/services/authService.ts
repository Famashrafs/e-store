import { createHash, randomBytes } from "node:crypto";
import type { PublicUser } from "../../../shared/user";
import { HttpError } from "../lib/errors";
import type { LoginInput, SignupInput } from "../lib/validation";
import {
  userRepository,
  type UserRecord,
} from "../models/userModel";
import { sessionRepository } from "../models/sessionModel";
import {
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from "./password";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
/** "Remember me" keeps the session for 30 days instead of 7. */
export const REMEMBERED_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export interface AuthSession {
  token: string;
  expiresAt: Date;
  ttlSeconds: number;
}

export interface AuthResult {
  user: PublicUser;
  session: AuthSession;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl ?? null,
  };
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function startSession(
  userId: string,
  ttlSeconds: number = SESSION_TTL_SECONDS
): Promise<AuthSession> {
  return createSession(userId, ttlSeconds);
}

async function createSession(
  userId: string,
  ttlSeconds: number
): Promise<AuthSession> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await sessionRepository.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
  });

  return { token, expiresAt, ttlSeconds };
}

export async function signup(input: SignupInput): Promise<AuthResult> {
  const existing = await userRepository.findByEmail(input.email);

  if (existing) {
    throw new HttpError(409, {
      error: "That email is already registered",
      fields: [
        { field: "email", message: "That email is already registered" },
      ],
    });
  }

  const passwordHash = await hashPassword(input.password);
  const user = await userRepository.create({
    email: input.email,
    name: input.name,
    passwordHash,
  });

  return { user: toPublicUser(user), session: await createSession(user.id, SESSION_TTL_SECONDS) };
}

/** Saves the profile details the account page edits. */
export async function updateProfile(
  userId: string,
  patch: { name?: string; avatarUrl?: string | null }
): Promise<PublicUser> {
  const updated = await userRepository.updateProfile(userId, patch);

  if (!updated) {
    throw new HttpError(404, { error: "Account not found" });
  }

  return toPublicUser(updated);
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await userRepository.findByEmail(input.email);

  if (!user) {
    // Same work as a real check, so a missing account is not faster to probe.
    await verifyDummyPassword(input.password);
    throw new HttpError(401, { error: "Invalid email or password" });
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.max(
      1,
      Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
    );

    throw new HttpError(429, {
      error: `Too many failed attempts. Try again in ${minutes} minute${
        minutes === 1 ? "" : "s"
      }.`,
    });
  }

  if (user.passwordHash === "") {
    // Google-only account: no password exists, so a password login can never match.
    await verifyDummyPassword(input.password);
    throw new HttpError(401, {
      error: "This account signs in with Google. Use Continue with Google.",
    });
  }

  const valid = await verifyPassword(input.password, user.passwordHash);

  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil =
      attempts >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCK_DURATION_MS)
        : null;

    await userRepository.recordFailedLogin(user.id, lockedUntil);

    throw new HttpError(401, { error: "Invalid email or password" });
  }

  await userRepository.clearFailedLogins(user.id);

  const ttlSeconds = input.rememberMe
    ? REMEMBERED_SESSION_TTL_SECONDS
    : SESSION_TTL_SECONDS;

  return {
    user: toPublicUser(user),
    session: await createSession(user.id, ttlSeconds),
  };
}

export async function logout(token: string | null): Promise<void> {
  if (token) {
    await sessionRepository.deleteByTokenHash(hashToken(token));
  }
}

export async function getUserForSession(
  token: string | null
): Promise<PublicUser | null> {
  if (!token) {
    return null;
  }

  const session = await sessionRepository.findValidByTokenHash(hashToken(token));

  if (!session) {
    return null;
  }

  const user = await userRepository.findById(session.userId);

  return user ? toPublicUser(user) : null;
}

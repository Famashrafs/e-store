import { HttpError } from "../lib/errors";
import { verifyGoogleIdToken } from "../lib/googleIdToken";
import { userRepository } from "../models/userModel";
import { startSession, toPublicUser, type AuthResult } from "./authService";

/**
 * The Google client id is public (it ships in the page), so one env var serves
 * both sides: the Vite build inlines VITE_GOOGLE_CLIENT_ID, and this server
 * reads the same value. GOOGLE_CLIENT_ID is accepted as the plain alternative.
 */
export function googleClientId(): string {
  const raw =
    (process.env.GOOGLE_CLIENT_ID ?? "").trim() ||
    (process.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();

  return raw;
}

export async function signInWithGoogle(credential: string): Promise<AuthResult> {
  const clientId = googleClientId();

  if (clientId === "") {
    throw new HttpError(503, {
      error:
        "Google sign-in is not set up on this server yet. Set VITE_GOOGLE_CLIENT_ID.",
    });
  }

  const identity = await verifyGoogleIdToken(credential, clientId);

  const byGoogleId = await userRepository.findByGoogleSub(identity.sub);

  if (byGoogleId) {
    return {
      user: toPublicUser(byGoogleId),
      session: await startSession(byGoogleId.id),
    };
  }

  const byEmail = await userRepository.findByEmail(identity.email);

  if (byEmail) {
    if (byEmail.googleSub && byEmail.googleSub !== identity.sub) {
      throw new HttpError(409, {
        error:
          "That email is already linked to a different Google account. Sign in with the password instead.",
      });
    }

    const linked =
      byEmail.googleSub === identity.sub
        ? byEmail
        : (await userRepository.linkGoogleSub(byEmail.id, identity.sub)) ?? byEmail;

    return { user: toPublicUser(linked), session: await startSession(linked.id) };
  }

  const name =
    identity.name !== "" ? identity.name : identity.email.split("@")[0] ?? "";

  const created = await userRepository.create({
    email: identity.email,
    name,
    passwordHash: "",
    googleSub: identity.sub,
  });

  return { user: toPublicUser(created), session: await startSession(created.id) };
}

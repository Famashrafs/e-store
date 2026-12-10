import type { Request, Response } from "express";
import { clearSessionCookie, readCookie, setSessionCookie, SESSION_COOKIE } from "../lib/cookies";
import {
  validateForgotPassword,
  validateGoogleCredential,
  validateLogin,
  validateResetPassword,
  validateSignup,
} from "../lib/validation";
import {
  getUserForSession,
  login,
  logout,
  signup,
} from "../services/authService";
import { signInWithGoogle } from "../services/googleAuthService";
import {
  isResetTokenUsable,
  requestPasswordReset,
  resetPassword,
} from "../services/passwordResetService";

export async function postSignup(req: Request, res: Response): Promise<void> {
  const result = validateSignup(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const { user, session } = await signup(result.value);

  setSessionCookie(res, session.token, session.ttlSeconds);
  res.status(201).json({ user });
}

export async function postLogin(req: Request, res: Response): Promise<void> {
  const result = validateLogin(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const { user, session } = await login(result.value);

  setSessionCookie(res, session.token, session.ttlSeconds);
  res.status(200).json({ user });
}

export async function postLogout(req: Request, res: Response): Promise<void> {
  await logout(readCookie(req, SESSION_COOKIE));
  clearSessionCookie(res);
  res.status(204).end();
}

export async function getMe(req: Request, res: Response): Promise<void> {
  const user = await getUserForSession(readCookie(req, SESSION_COOKIE));

  if (!user) {
    res.status(401).json({ error: "You need to sign in" });
    return;
  }

  res.json({ user });
}

function clientAddress(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}

export async function postGoogle(req: Request, res: Response): Promise<void> {
  const result = validateGoogleCredential(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  const { user, session } = await signInWithGoogle(result.value.credential);

  setSessionCookie(res, session.token, session.ttlSeconds);
  res.status(200).json({ user });
}

export async function postForgotPassword(
  req: Request,
  res: Response
): Promise<void> {
  const result = validateForgotPassword(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  await requestPasswordReset({
    email: result.value.email,
    address: clientAddress(req),
  });

  res.status(200).json({
    message:
      "If that email has an account, a reset link is on its way. The link works once and expires in 60 minutes.",
  });
}

export async function getResetPasswordToken(
  req: Request,
  res: Response
): Promise<void> {
  const token = typeof req.params.token === "string" ? req.params.token : "";
  const valid = await isResetTokenUsable(token);

  res.status(200).json({ valid });
}

export async function postResetPassword(
  req: Request,
  res: Response
): Promise<void> {
  const result = validateResetPassword(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  await resetPassword({
    token: result.value.token,
    password: result.value.password,
    address: clientAddress(req),
  });

  res.status(200).json({
    message: "Your password is changed. Sign in with the new one.",
  });
}

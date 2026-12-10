import type { NextFunction, Request, Response } from "express";
import { readCookie, SESSION_COOKIE } from "../lib/cookies";
import { getUserForSession } from "../services/authService";

/** Attaches req.user when the request carries a valid session cookie. */
export async function loadSession(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = readCookie(req, SESSION_COOKIE);
  const user = await getUserForSession(token);

  if (user) {
    req.user = user;
  }

  next();
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: "You need to sign in" });
    return;
  }

  next();
}

/**
 * Admin-only. A signed-in customer gets 403, not 404: the page exists, they
 * just may not use it, and pretending it does not exist only confuses them.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: "You need to sign in" });
    return;
  }

  if (req.user.role !== "admin") {
    res.status(403).json({ error: "This account is not an admin" });
    return;
  }

  next();
}

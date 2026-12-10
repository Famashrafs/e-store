import type { Request, Response } from "express";
import { validateProfileUpdate } from "../lib/validation";
import { updateProfile } from "../services/authService";

/** PATCH /api/account - saves the name and profile picture the account page edits. */
export async function patchAccount(req: Request, res: Response): Promise<void> {
  const result = validateProfileUpdate(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Check the highlighted fields", fields: result.fields });
    return;
  }

  const user = await updateProfile(req.user!.id, result.value);

  res.json({ user });
}

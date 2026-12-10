import type { Request, Response } from "express";
import { validateOrderItems } from "../lib/validation";
import { validateCartLines } from "../services/cartService";

/**
 * POST /api/cart/validate - per-line availability for the lines a client holds.
 * The same validation as an order, so a malformed cart is refused here too.
 */
export async function postCartValidation(
  req: Request,
  res: Response
): Promise<void> {
  const result = validateOrderItems(req.body);

  if (!result.ok) {
    res.status(400).json({ error: "Validation failed", fields: result.fields });
    return;
  }

  res.json(await validateCartLines(result.value));
}

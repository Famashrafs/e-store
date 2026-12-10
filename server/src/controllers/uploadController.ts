import type { Request, Response } from "express";
import {
  MAX_IMAGE_BYTES,
  sniffImageType,
  storeImage,
  sweepUnreferencedImages,
} from "../services/imageService";

const DATA_URL = /^data:(image\/[a-z.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

/** The smaller copies the browser sends with the picture. */
const MAX_VARIANT_BYTES = 1_500_000;

function decode(raw: string): Buffer {
  const match = DATA_URL.exec(raw);

  return Buffer.from(match?.[2] ?? raw, "base64");
}

function readVariant(value: unknown): Buffer | null | "invalid" {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string" || value.trim() === "") {
    return "invalid";
  }

  const buffer = decode(value.trim());

  if (buffer.length === 0 || buffer.length > MAX_VARIANT_BYTES) {
    return "invalid";
  }

  return sniffImageType(buffer) ? buffer : "invalid";
}

/**
 * POST /api/admin/uploads - takes one picture as a base64 data URL and stores
 * it. The browser shrinks the picture before it gets here; this route checks
 * the size and reads the real type from the bytes, whatever the client claims.
 */
export async function postImageUpload(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as { data?: unknown } | null;
  const raw = typeof body?.data === "string" ? body.data.trim() : "";

  if (raw === "") {
    res.status(400).json({ error: "Send the picture as a base64 data URL in data" });
    return;
  }

  const buffer = decode(raw);

  if (buffer.length === 0) {
    res.status(400).json({ error: "That file is not a readable picture" });
    return;
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    res.status(413).json({
      error: `Pictures must be ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB or smaller`,
    });
    return;
  }

  const contentType = sniffImageType(buffer);

  if (!contentType) {
    res.status(415).json({ error: "Only JPEG, PNG, WebP or GIF pictures are accepted" });
    return;
  }

  const body2 = req.body as { medium?: unknown; small?: unknown };
  const medium = readVariant(body2.medium);
  const small = readVariant(body2.small);

  if (medium === "invalid" || small === "invalid") {
    res.status(400).json({ error: "The smaller copies must be pictures too" });
    return;
  }

  // Every upload is also a chance to clear pictures nobody kept, so an
  // abandoned upload does not wait for the next product save.
  await sweepUnreferencedImages();

  res.status(201).json(
    await storeImage(buffer, contentType, {
      ...(medium ? { medium } : {}),
      ...(small ? { small } : {}),
    })
  );
}

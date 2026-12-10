import mongoose from "mongoose";
import { ImageModel } from "../models/imageModel";
import { productRepository } from "../models/productModel";

/** The most bytes one picture may take. Vercel caps a function request body at
 * 4.5 MB, and base64 adds a third on top, so the stored picture stays small. */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export type ImageKind = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

/**
 * The type is read from the bytes themselves, not from what the browser said,
 * so a renamed file cannot smuggle something else past the check.
 */
export function sniffImageType(buffer: Buffer): ImageKind | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return "image/gif";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export type ImageSize = "full" | "medium" | "small";

export const IMAGE_SIZES: ImageSize[] = ["full", "medium", "small"];

export interface ImageVariants {
  medium?: Buffer;
  small?: Buffer;
}

export interface StoredImageLink {
  url: string;
  bytes: number;
  contentType: ImageKind;
}

export async function storeImage(
  buffer: Buffer,
  contentType: ImageKind,
  variants: ImageVariants = {}
): Promise<StoredImageLink> {
  const doc = await ImageModel.create({
    contentType,
    bytes: buffer.length,
    data: buffer,
    ...(variants.medium ? { medium: variants.medium } : {}),
    ...(variants.small ? { small: variants.small } : {}),
  });

  return {
    url: `/api/images/${String(doc._id)}`,
    bytes: buffer.length,
    contentType,
  };
}

/** The image id inside a /api/images/<id> address, or null for any other link. */
export function imageIdFromUrl(url: string): string | null {
  const match = /^\/api\/images\/([a-f0-9]{24})$/i.exec(url.trim());

  return match?.[1] ?? null;
}

/**
 * Deletes a stored picture, but only once no product points at it. A picture
 * still in use is left alone, so removing one from a form that was never saved
 * can never break a product page.
 */
export async function deleteImageIfUnreferenced(
  id: string
): Promise<"deleted" | "missing" | "referenced"> {
  if (!mongoose.isValidObjectId(id)) {
    return "missing";
  }

  const referenced = new Set(
    (await productRepository.listImageUrls())
      .map(imageIdFromUrl)
      .filter((value): value is string => value !== null)
  );

  if (referenced.has(id)) {
    return "referenced";
  }

  const result = await ImageModel.deleteOne({ _id: id }).exec();

  return result.deletedCount === 0 ? "missing" : "deleted";
}

/**
 * Removes uploaded pictures no product points at. Only pictures older than an
 * hour are swept, so a picture uploaded for a product that is still being
 * edited is never taken away underneath the form.
 */
export async function sweepUnreferencedImages(): Promise<number> {
  const referenced = new Set(
    (await productRepository.listImageUrls())
      .map(imageIdFromUrl)
      .filter((value): value is string => value !== null)
  );

  const cutoff = new Date(Date.now() - 60 * 60 * 1000);
  const docs = await ImageModel.find({ createdAt: { $lt: cutoff } })
    .select("_id")
    .lean<{ _id: mongoose.Types.ObjectId }[]>()
    .exec();

  const stale = docs
    .map((doc) => String(doc._id))
    .filter((id) => !referenced.has(id));

  if (stale.length === 0) {
    return 0;
  }

  const result = await ImageModel.deleteMany({ _id: { $in: stale } }).exec();

  return result.deletedCount ?? 0;
}

export interface ImagePayload {
  data: Buffer;
  contentType: string;
  bytes: number;
}

export async function readImage(
  id: string,
  size: ImageSize = "full"
): Promise<ImagePayload | null> {
  if (!mongoose.isValidObjectId(id)) {
    return null;
  }

  // Not `.lean()`: the document casts the stored binary back to a Buffer,
  // which a lean query leaves as a BSON Binary that would be served empty.
  const doc = await ImageModel.findById(id)
    .select("contentType bytes data medium small")
    .exec();

  if (!doc || !doc.data) {
    return null;
  }

  const asBuffer = (value: unknown): Buffer | null => {
    const raw = value as Buffer | { buffer?: Uint8Array } | undefined;

    if (!raw) {
      return null;
    }

    const buffer = Buffer.isBuffer(raw)
      ? raw
      : Buffer.from((raw as { buffer?: Uint8Array }).buffer ?? []);

    return buffer.length > 0 ? buffer : null;
  };

  const data =
    (size === "medium" ? asBuffer(doc.medium) : size === "small" ? asBuffer(doc.small) : null) ??
    asBuffer(doc.data);

  if (!data || data.length === 0) {
    return null;
  }

  return {
    data,
    contentType: doc.contentType,
    bytes: doc.bytes,
  };
}

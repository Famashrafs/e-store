import mongoose, { Schema } from "mongoose";

/**
 * Product pictures live in MongoDB, not on disk. A serverless deployment has no
 * writable disk that survives a request, so the database is the only copy: the
 * bytes are stored here and served back by GET /api/images/:id. Documents are
 * capped well under Mongo's 16 MB limit by the upload validator.
 */
export interface StoredImage {
  contentType: string;
  bytes: number;
  /** The picture as uploaded, at most 1600px on the long edge. */
  data: Buffer;
  /** An 800px copy, for the product page's main picture. */
  medium?: Buffer;
  /** A 320px copy, for grids, thumbnails and cart lines. */
  small?: Buffer;
  createdAt: Date;
}

const imageSchema = new Schema<StoredImage>({
  contentType: { type: String, required: true },
  bytes: { type: Number, required: true },
  data: { type: Buffer, required: true },
  medium: { type: Buffer, default: undefined },
  small: { type: Buffer, default: undefined },
  createdAt: { type: Date, default: () => new Date() },
});

export const ImageModel = mongoose.model<StoredImage>("Image", imageSchema);

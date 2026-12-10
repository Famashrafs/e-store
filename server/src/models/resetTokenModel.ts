import mongoose, { Schema } from "mongoose";

export interface ResetTokenRecord {
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface ResetTokenRepository {
  create(input: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }): Promise<void>;
  /** Consumes the token in one atomic step, so a link only ever works once. */
  consume(tokenHash: string): Promise<ResetTokenRecord | null>;
  findValidByHash(tokenHash: string): Promise<ResetTokenRecord | null>;
  deleteAllForUser(userId: string): Promise<void>;
}

interface ResetTokenDoc {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

const resetTokenSchema = new Schema<ResetTokenDoc>(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { versionKey: false }
);

// Expired links clean themselves up.
resetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ResetTokenModel = mongoose.model<ResetTokenDoc>(
  "PasswordResetToken",
  resetTokenSchema
);

function toRecord(doc: ResetTokenDoc & { _id: mongoose.Types.ObjectId }): ResetTokenRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId,
    expiresAt: doc.expiresAt,
  };
}

export const resetTokenRepository: ResetTokenRepository = {
  async create({ tokenHash, userId, expiresAt }) {
    await ResetTokenModel.create({ tokenHash, userId, expiresAt });
  },

  async consume(tokenHash) {
    const doc = await ResetTokenModel.findOneAndUpdate(
      { tokenHash, usedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { usedAt: new Date() } },
      { returnDocument: "after" }
    ).exec();

    return doc ? toRecord(doc) : null;
  },

  async findValidByHash(tokenHash) {
    const doc = await ResetTokenModel.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    }).exec();

    return doc ? toRecord(doc) : null;
  },

  async deleteAllForUser(userId) {
    await ResetTokenModel.deleteMany({ userId }).exec();
  },
};

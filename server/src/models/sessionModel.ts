import mongoose, { Schema } from "mongoose";

export interface SessionRecord {
  userId: string;
  expiresAt: Date;
}

export interface SessionRepository {
  create(input: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }): Promise<void>;
  findValidByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  deleteByTokenHash(tokenHash: string): Promise<void>;
  deleteAllForUser(userId: string): Promise<void>;
}

interface SessionDoc {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}

const sessionSchema = new Schema<SessionDoc>(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false }
);

// Mongo drops sessions on its own once they expire.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SessionModel = mongoose.model<SessionDoc>("Session", sessionSchema);

export const sessionRepository: SessionRepository = {
  async create({ tokenHash, userId, expiresAt }) {
    await SessionModel.create({ tokenHash, userId, expiresAt });
  },

  async findValidByTokenHash(tokenHash) {
    const doc = await SessionModel.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).exec();

    return doc ? { userId: doc.userId, expiresAt: doc.expiresAt } : null;
  },

  async deleteByTokenHash(tokenHash) {
    await SessionModel.deleteOne({ tokenHash }).exec();
  },

  async deleteAllForUser(userId) {
    await SessionModel.deleteMany({ userId }).exec();
  },
};

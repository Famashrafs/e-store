import mongoose, { Schema, type HydratedDocument } from "mongoose";
import type { UserRole } from "../../../shared/user";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl: string | null;
  passwordHash: string;
  googleSub: string | null;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
}

export interface UserRepository {
  create(input: {
    email: string;
    name: string;
    passwordHash: string;
    googleSub?: string | null;
  }): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByGoogleSub(googleSub: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  linkGoogleSub(id: string, googleSub: string): Promise<UserRecord | null>;
  setPasswordHash(id: string, passwordHash: string): Promise<void>;
  recordFailedLogin(id: string, lockedUntil: Date | null): Promise<void>;
  clearFailedLogins(id: string): Promise<void>;
  updateProfile(
    id: string,
    patch: { name?: string; avatarUrl?: string | null }
  ): Promise<UserRecord | null>;
}

interface UserDoc {
  email: string;
  name: string;
  role: UserRole;
  avatarUrl: string | null;
  passwordHash: string;
  googleSub?: string | null;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
}

const userSchema = new Schema<UserDoc>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, default: "" },
    // A small data URL or a link to a hosted picture; null until the customer
    // adds one, so the header can fall back to their initials.
    avatarUrl: { type: String, default: null },
    role: {
      type: String,
      required: true,
      enum: ["customer", "admin"] satisfies UserRole[],
      default: "customer",
    },
    // Empty for accounts that only ever sign in with Google.
    passwordHash: { type: String, default: "" },
    // Google's stable account id ("sub"). Sparse + unique so one Google
    // account cannot be linked to two users.
    googleSub: { type: String, unique: true, sparse: true },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false }
);

export const UserModel = mongoose.model<UserDoc>("User", userSchema);

type UserDocument = HydratedDocument<UserDoc>;

function toRecord(doc: UserDocument): UserRecord {
  return {
    id: doc._id.toString(),
    email: doc.email,
    name: doc.name ?? "",
    role: doc.role ?? "customer",
    avatarUrl: doc.avatarUrl ?? null,
    passwordHash: doc.passwordHash,
    googleSub: doc.googleSub ?? null,
    failedLoginAttempts: doc.failedLoginAttempts ?? 0,
    lockedUntil: doc.lockedUntil ?? null,
  };
}

export const userRepository: UserRepository = {
  async create({ email, name, passwordHash, googleSub }) {
    const doc = await UserModel.create({
      email,
      name,
      passwordHash,
      googleSub: googleSub ?? undefined,
    });

    return toRecord(doc);
  },

  async findByEmail(email) {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).exec();

    return doc ? toRecord(doc) : null;
  },

  async findByGoogleSub(googleSub) {
    const doc = await UserModel.findOne({ googleSub }).exec();

    return doc ? toRecord(doc) : null;
  },

  async linkGoogleSub(id, googleSub) {
    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: { googleSub } },
      { returnDocument: "after" }
    ).exec();

    return doc ? toRecord(doc) : null;
  },

  async setPasswordHash(id, passwordHash) {
    await UserModel.updateOne(
      { _id: id },
      { $set: { passwordHash, failedLoginAttempts: 0, lockedUntil: null } }
    ).exec();
  },

  async findById(id) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const doc = await UserModel.findById(id).exec();

    return doc ? toRecord(doc) : null;
  },

  async recordFailedLogin(id, lockedUntil) {
    await UserModel.updateOne(
      { _id: id },
      { $inc: { failedLoginAttempts: 1 }, $set: { lockedUntil } }
    ).exec();
  },

  async updateProfile(id, patch) {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const doc = await UserModel.findByIdAndUpdate(
      id,
      { $set: patch },
      { returnDocument: "after" }
    ).exec();

    return doc ? toRecord(doc) : null;
  },

  async clearFailedLogins(id) {
    await UserModel.updateOne(
      { _id: id },
      { $set: { failedLoginAttempts: 0, lockedUntil: null } }
    ).exec();
  },
};

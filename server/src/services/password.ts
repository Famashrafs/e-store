import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// Used to keep the timing of "unknown email" close to "wrong password".
const DUMMY_HASH =
  "$2b$12$rwmYg1KfzYut0kqzP7M6feCJnHo2NrJCZlCLrNpo1N/YfILegMoSy";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function verifyDummyPassword(password: string): Promise<boolean> {
  return bcrypt.compare(password, DUMMY_HASH);
}

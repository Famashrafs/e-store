import mongoose from "mongoose";

export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Copy server/.env.example to .env and point it at your database."
    );
  }

  return uri;
}

export async function connectToDatabase(uri: string = getMongoUri()): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(uri);
}

export async function disconnectFromDatabase(): Promise<void> {
  await mongoose.disconnect();
}

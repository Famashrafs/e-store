import type { IncomingMessage, ServerResponse } from "node:http";
import app from "./app";
import { connectToDatabase } from "./db/connect";

/**
 * The Vercel serverless entry, bundled by scripts/build-api.mjs into
 * api/index.js. It wraps the same Express app the local server uses, so both
 * paths behave identically.
 *
 * This file is not the deployed function itself: Vercel runs api/index.js, and
 * that file is a single self-contained bundle. Keeping the handler here means
 * Vercel never has to resolve a relative import of TypeScript source at
 * runtime, which is what broke the deployed function.
 */
let connection: Promise<void> | null = null;

function ensureDatabase(): Promise<void> {
  if (connection === null) {
    connection = connectToDatabase().catch((error: unknown) => {
      connection = null;
      throw error;
    });
  }

  return connection;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  // Keep Express on the public path even if the rewrite hands us /api/index.
  if (req.url?.startsWith("/api/index")) {
    req.url = req.url.replace("/api/index", "/api");
  }

  // The health check answers whether the database is reachable, so it runs
  // without the connection gate below.
  if (req.url !== "/api/health") {
    try {
      await ensureDatabase();
    } catch {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ error: "Database unavailable" }));
      return;
    }
  }

  app(req, res);
}

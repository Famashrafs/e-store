import type { IncomingMessage, ServerResponse } from "node:http";
import app from "../server/src/app";
import { connectToDatabase } from "../server/src/db/connect";

/**
 * Vercel serverless entry. The function is routed from /api/* and wraps the
 * same Express app the local server uses, so both paths behave identically.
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

  try {
    await ensureDatabase();
  } catch {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "Database unavailable" }));
    return;
  }

  app(req, res);
}

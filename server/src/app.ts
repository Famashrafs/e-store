/// <reference path="./types/express.d.ts" />
// The line above keeps the Express Request augmentation in every program that
// imports this file. Vercel compiles the api/ function with a program rooted at
// api/index.ts, which never sees server/tsconfig.json's include list, so without
// this reference req.user is untyped there while typechecking fine locally.
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { buildCorsOptions } from "./config/cors";
import { HttpError } from "./lib/errors";
import { connectToDatabase } from "./db/connect";
import { loadSession } from "./middleware/auth";
import accountRoutes from "./routes/accountRoutes";
import adminRoutes from "./routes/adminRoutes";
import cartRoutes from "./routes/cartRoutes";
import authRoutes from "./routes/authRoutes";
import orderRoutes from "./routes/orderRoutes";
import imageRoutes from "./routes/imageRoutes";
import productRoutes from "./routes/productRoutes";

const app = express();

app.use(cors(buildCorsOptions()));
// A profile picture travels as a small data URL, so the body limit is above
// Express's 100 KB default.
// Product pictures travel as base64, so the upload route gets a bigger body
// limit than the rest of the API (a 3 MB picture is about 4 MB encoded).
const jsonDefault = express.json({ limit: "1mb" });
const jsonUpload = express.json({ limit: "6mb" });

app.use((req, res, next) =>
  req.path === "/api/admin/uploads" ? jsonUpload(req, res, next) : jsonDefault(req, res, next)
);

app.use(loadSession);

// A deployment check that says whether the database is reachable, without
// leaking anything about it. Useful on Vercel, where a missing environment
// variable otherwise only shows up as a 500 on every data route.
app.get("/api/health", async (_req: Request, res: Response) => {
  if (!process.env.MONGODB_URI) {
    res.status(503).json({ ok: false, database: "not-configured" });
    return;
  }

  try {
    await connectToDatabase();
    res.json({ ok: true, database: "connected" });
  } catch {
    res.status(503).json({ ok: false, database: "unreachable" });
  }
});

app.use("/api/images", imageRoutes);
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/orders", orderRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json(error.body);
    return;
  }

  const message = error instanceof Error ? error.message : "Unexpected error";

  res.status(500).json({ error: message });
});

export default app;

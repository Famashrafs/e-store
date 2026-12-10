import app from "./app";
import { connectToDatabase } from "./db/connect";
import { sweepUnreferencedImages } from "./services/imageService";

const port = Number(process.env.PORT ?? 4000);

async function start(): Promise<void> {
  await connectToDatabase();

  app.listen(port, () => {
    console.log(`e-store API listening on http://localhost:${port}`);
  });

  // A long-running server sweeps on its own, so an upload nobody saved is
  // cleared even if no product is ever edited again. On Vercel the daily cron
  // in vercel.json does the same job.
  const sweep = setInterval(() => {
    void sweepUnreferencedImages().catch((error: unknown) => {
      console.error("Sweep of unused pictures failed:", error);
    });
  }, 10 * 60 * 1000);

  sweep.unref?.();
}

start().catch((error: unknown) => {
  console.error("Failed to start the e-store API:", error);
  process.exit(1);
});

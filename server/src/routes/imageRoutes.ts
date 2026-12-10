import { Router } from "express";
import { IMAGE_SIZES, readImage, type ImageSize } from "../services/imageService";

const router = Router();

/**
 * GET /api/images/:id - serves a stored picture. `?v=small` (320px) and
 * `?v=medium` (800px) serve the copies made at upload; anything else serves
 * the full picture. The id never changes its bytes, so it can be cached
 * forever by the browser and the CDN in front.
 */
router.get("/:id", async (req, res) => {
  const asked = String(req.query.v ?? "full").toLowerCase();
  const size: ImageSize = (IMAGE_SIZES as string[]).includes(asked)
    ? (asked as ImageSize)
    : "full";
  const image = await readImage(String(req.params.id ?? ""), size);

  if (!image) {
    res.status(404).json({ error: "Image not found" });
    return;
  }

  res.setHeader("Content-Type", image.contentType);
  res.setHeader("Content-Length", String(image.data.length));
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(image.data);
});

export default router;

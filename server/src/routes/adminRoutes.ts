import { Router } from "express";
import {
  deleteUpload,
  getAdminOrders,
  getAdminProducts,
  patchProduct,
  patchProductStock,
  postCancelOrder,
  postProduct,
  sweepUploads,
} from "../controllers/adminController";
import { postImageUpload } from "../controllers/uploadController";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

// The sweep is also called by the daily cron job, which carries the
// x-vercel-cron header instead of a session, so it sits before the guard.
router.get("/uploads/sweep", sweepUploads);

// Every route below needs a signed-in admin account.
router.use(requireAuth, requireAdmin);

router.get("/products", getAdminProducts);
router.post("/products", postProduct);
router.patch("/products/:id", patchProduct);
router.patch("/products/:id/stock", patchProductStock);
// Product pictures are uploaded one at a time, before the product is saved.
router.post("/uploads", postImageUpload);
router.delete("/uploads/:id", deleteUpload);

router.get("/orders", getAdminOrders);
router.post("/orders/:id/cancel", postCancelOrder);

export default router;

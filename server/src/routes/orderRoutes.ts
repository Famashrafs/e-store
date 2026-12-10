import { Router } from "express";
import {
  getOrderById,
  getOrders,
  postOrder,
} from "../controllers/orderController";
import { requireAuth } from "../middleware/auth";

const router = Router();

// Guests can order; reading orders needs an account.
router.post("/", postOrder);
router.get("/", requireAuth, getOrders);
router.get("/:id", requireAuth, getOrderById);

export default router;

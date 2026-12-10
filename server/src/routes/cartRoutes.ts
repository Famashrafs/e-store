import { Router } from "express";
import { postCartValidation } from "../controllers/cartController";

const router = Router();

// Guests can check a cart: it reads nothing private and writes nothing.
router.post("/validate", postCartValidation);

export default router;

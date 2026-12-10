import { Router } from "express";
import { patchAccount } from "../controllers/accountController";
import { requireAuth } from "../middleware/auth";

const router = Router();

/** The account page asks for the signed-in customer's own record. */
router.get("/", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch("/", requireAuth, patchAccount);

export default router;

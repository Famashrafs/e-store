import { Router } from "express";
import {
  getMe,
  getResetPasswordToken,
  postForgotPassword,
  postGoogle,
  postLogin,
  postLogout,
  postResetPassword,
  postSignup,
} from "../controllers/authController";

const router = Router();

router.post("/signup", postSignup);
router.post("/login", postLogin);
router.post("/google", postGoogle);
router.post("/forgot-password", postForgotPassword);
router.get("/reset-password/:token", getResetPasswordToken);
router.post("/reset-password", postResetPassword);
router.post("/logout", postLogout);
router.get("/me", getMe);

export default router;

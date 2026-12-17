
import express from "express";

import {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

const router = express.Router();

// Registration and email verification
router.post("/register", register);
router.post("/verify-email", verifyEmail);

// Login and session management
router.post("/login", login);
router.post("/refresh-token", refreshToken);
router.post("/logout", logout);

// Password recovery
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;

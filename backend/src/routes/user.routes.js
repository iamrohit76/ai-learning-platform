
import express from "express";

import {
  getProfile,
  updateProfile,
  changePassword,
} from "../controllers/user.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Get logged-in user profile
router.get("/profile", protect, getProfile);

// Update logged-in user profile
router.patch("/profile", protect, updateProfile);

// Change logged-in user password
router.patch("/change-password", protect, changePassword);

export default router;

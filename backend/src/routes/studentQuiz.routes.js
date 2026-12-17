
import express from "express";

import {
  getPublishedQuizzesController,
} from "../controllers/studentQuiz.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Only authenticated students can access these routes.
router.use(protect, authorize("student"));

// Get published quizzes with pagination.
router.get("/", getPublishedQuizzesController);

export default router;

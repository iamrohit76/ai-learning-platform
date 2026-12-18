
import express from "express";

import {
  getPublishedQuizzesController,
  startQuizAttemptController,
  submitQuizAttemptController,
  getQuizAttemptResultController,
} from "../controllers/studentQuiz.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Only authenticated students can access these routes.
router.use(protect, authorize("student"));

// Get published quizzes.
router.get("/", getPublishedQuizzesController);

// Start a quiz attempt.
router.post("/:quizId/start", startQuizAttemptController);

// Submit and evaluate a quiz attempt.
router.post(
  "/attempts/:attemptId/submit",
  submitQuizAttemptController
);

// Get evaluated quiz result.
router.get(
  "/attempts/:attemptId/result",
  getQuizAttemptResultController
);

export default router;

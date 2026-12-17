
import express from "express";

import {
  createQuizController,
  getQuizzesController,
  getQuizByIdController,
  updateQuizController,
  deleteQuizController,
  updateQuizStatusController,
  addApprovedAIQuestionsController,
} from "../controllers/quiz.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// All quiz management routes require authentication
// and instructor/admin role.
router.use(protect, authorize("instructor", "admin"));

// Create quiz
router.post("/", createQuizController);

// Get all quizzes with pagination
router.get("/", getQuizzesController);

// Add instructor-approved AI questions
router.post("/:id/questions", addApprovedAIQuestionsController);

// Update quiz details
router.patch("/:id", updateQuizController);

// Update quiz status
router.patch("/:id/status", updateQuizStatusController);

// Delete quiz
router.delete("/:id", deleteQuizController);

// Get one quiz with its questions
router.get("/:id", getQuizByIdController);

export default router;

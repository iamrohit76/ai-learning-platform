
import express from "express";

import {
  summarizeController,
  explainTopicController,
  generateQuestionsController,
  answerCourseQuestionController,
  createConversationController,
  getStudentConversationsController,
  getConversationByIdController,
  archiveConversationController,
  sendConversationMessageController,
} from "../controllers/ai.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// All AI routes require authentication
router.use(protect);

// Generate summary
router.post("/summarize", summarizeController);

// Explain topic
router.post("/explain", explainTopicController);

// Generate quiz questions using AI
router.post("/generate-questions", generateQuestionsController);

// Answer student question using enrolled course material
router.post(
  "/ask-course-question",
  answerCourseQuestionController
);

// Create a new AI conversation
router.post("/conversations", createConversationController);

// Get student conversation history
router.get("/conversations", getStudentConversationsController);

// Get a single conversation
router.get(
  "/conversations/:id",
  getConversationByIdController
);

// Archive a conversation
router.patch(
  "/conversations/:id/archive",
  archiveConversationController
);

// Send message and save AI response
router.post(
  "/conversations/:id/messages",
  sendConversationMessageController
);

export default router;

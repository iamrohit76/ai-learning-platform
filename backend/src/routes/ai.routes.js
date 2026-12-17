
import express from "express";

import {
  summarizeController,
  explainTopicController,
  generateQuestionsController,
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

export default router;

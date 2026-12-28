
import express from "express";

import {
  summarizeController,
  lessonSummaryController,
  explainTopicController,
  generateQuestionsController,
  answerCourseQuestionController,
  createConversationController,
  getStudentConversationsController,
  getConversationByIdController,
  archiveConversationController,
  sendConversationMessageController,
  getStudentAIAnalyticsController,
  generateAIDraftController,
  getInstructorAIDraftsController,
  getInstructorAIDraftByIdController,
  updateInstructorAIDraftController,
  deleteInstructorAIDraftController,
} from "../controllers/ai.controller.js";

import { protect, authorize } from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: AI Learning
 *   description: AI-powered learning and conversation features
 */

// All AI routes require authentication
router.use(protect);

/**
 * @swagger
 * /api/ai/summarize:
 *   post:
 *     summary: Generate an AI summary
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *                 example: Explain the fundamentals of Java programming.
 *     responses:
 *       200:
 *         description: Summary generated successfully
 *       400:
 *         description: Invalid request
 */
router.post("/summarize", summarizeController);
router.post("/lessons/:lessonId/summary", authorize("student"), lessonSummaryController);

/**
 * @swagger
 * /api/ai/explain:
 *   post:
 *     summary: Explain a topic using AI
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               topic:
 *                 type: string
 *                 example: Object Oriented Programming
 *     responses:
 *       200:
 *         description: Topic explained successfully
 */
router.post("/explain", explainTopicController);

/**
 * @swagger
 * /api/ai/generate-questions:
 *   post:
 *     summary: Generate quiz questions using AI
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               topic:
 *                 type: string
 *                 example: Java Collections Framework
 *               numberOfQuestions:
 *                 type: integer
 *                 example: 5
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced]
 *     responses:
 *       200:
 *         description: Questions generated successfully
 */
router.post("/generate-questions", generateQuestionsController);

/**
 * @swagger
 * /api/ai/ask-course-question:
 *   post:
 *     summary: Answer a question using enrolled course material
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               courseId:
 *                 type: string
 *               question:
 *                 type: string
 *                 example: Explain the main concepts in this lesson.
 *     responses:
 *       200:
 *         description: Course-related answer generated
 *       403:
 *         description: Course enrollment required
 */
router.post(
  "/ask-course-question",
  answerCourseQuestionController
);

/**
 * @swagger
 * /api/ai/conversations:
 *   post:
 *     summary: Create a new AI conversation
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Conversation created successfully
 */
router.post("/conversations", createConversationController);

/**
 * @swagger
 * /api/ai/conversations:
 *   get:
 *     summary: Get student conversation history
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Conversation history retrieved successfully
 */
router.get("/conversations", getStudentConversationsController);

/**
 * @swagger
 * /api/ai/conversations/{id}:
 *   get:
 *     summary: Get a single AI conversation
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Conversation retrieved successfully
 *       404:
 *         description: Conversation not found
 */
router.get(
  "/conversations/:id",
  getConversationByIdController
);

/**
 * @swagger
 * /api/ai/conversations/{id}/archive:
 *   patch:
 *     summary: Archive an AI conversation
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Conversation archived successfully
 *       404:
 *         description: Conversation not found
 */
router.patch(
  "/conversations/:id/archive",
  archiveConversationController
);

/**
 * @swagger
 * /api/ai/conversations/{id}/messages:
 *   post:
 *     summary: Send a message and save AI response
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message]
 *             properties:
 *               message:
 *                 type: string
 *                 example: Explain inheritance in Java with an example.
 *     responses:
 *       200:
 *         description: AI response generated and saved
 *       404:
 *         description: Conversation not found
 */
router.post(
  "/conversations/:id/messages",
  sendConversationMessageController
);
/**
 * @swagger
 * /api/ai/analytics:
 *   get:
 *     summary: Get student AI performance analytics
 *     tags: [AI Learning]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Student AI analytics fetched successfully
 *       401:
 *         description: Authentication required
 */
router.get(
  "/analytics",
  getStudentAIAnalyticsController
);

router.post("/drafts", authorize("instructor", "admin"), generateAIDraftController);
router.get("/drafts", authorize("instructor", "admin"), getInstructorAIDraftsController);
router.get("/drafts/:id", authorize("instructor", "admin"), getInstructorAIDraftByIdController);
router.patch("/drafts/:id", authorize("instructor", "admin"), updateInstructorAIDraftController);
router.delete("/drafts/:id", authorize("instructor", "admin"), deleteInstructorAIDraftController);

export default router;

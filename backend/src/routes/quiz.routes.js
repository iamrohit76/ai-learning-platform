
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

/**
 * @swagger
 * tags:
 *   name: Quizzes
 *   description: Instructor quiz creation and management
 */

// All quiz management routes require authentication
// and instructor/admin role.
router.use(protect, authorize("instructor", "admin"));

/**
 * @swagger
 * /api/quizzes:
 *   post:
 *     summary: Create a quiz
 *     tags: [Quizzes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - duration
 *               - passingMarks
 *               - questions
 *             properties:
 *               title:
 *                 type: string
 *                 example: Java Fundamentals Quiz
 *               description:
 *                 type: string
 *               course:
 *                 type: string
 *                 nullable: true
 *               duration:
 *                 type: integer
 *                 example: 30
 *               passingMarks:
 *                 type: number
 *                 example: 10
 *               questions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Quiz created successfully
 *       400:
 *         description: Invalid quiz data
 */
router.post("/", createQuizController);

/**
 * @swagger
 * /api/quizzes:
 *   get:
 *     summary: Get all quizzes with pagination
 *     tags: [Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Quizzes retrieved successfully
 */
router.get("/", getQuizzesController);

/**
 * @swagger
 * /api/quizzes/{id}/questions:
 *   post:
 *     summary: Add instructor-approved AI questions to a quiz
 *     tags: [Quizzes]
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
 *             required: [questions]
 *             properties:
 *               questions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Approved questions added successfully
 *       400:
 *         description: Invalid question data
 *       404:
 *         description: Quiz not found
 */
router.post("/:id/questions", addApprovedAIQuestionsController);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   patch:
 *     summary: Update quiz details
 *     tags: [Quizzes]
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
 *     responses:
 *       200:
 *         description: Quiz updated successfully
 *       400:
 *         description: Invalid quiz data
 *       404:
 *         description: Quiz not found
 */
router.patch("/:id", updateQuizController);

/**
 * @swagger
 * /api/quizzes/{id}/status:
 *   patch:
 *     summary: Update quiz status
 *     tags: [Quizzes]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [draft, published, archived]
 *     responses:
 *       200:
 *         description: Quiz status updated successfully
 *       400:
 *         description: Invalid status
 *       404:
 *         description: Quiz not found
 */
router.patch("/:id/status", updateQuizStatusController);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   delete:
 *     summary: Delete a quiz
 *     tags: [Quizzes]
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
 *         description: Quiz deleted successfully
 *       404:
 *         description: Quiz not found
 */
router.delete("/:id", deleteQuizController);

/**
 * @swagger
 * /api/quizzes/{id}:
 *   get:
 *     summary: Get one quiz with its questions
 *     tags: [Quizzes]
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
 *         description: Quiz retrieved successfully
 *       404:
 *         description: Quiz not found
 */
router.get("/:id", getQuizByIdController);

export default router;

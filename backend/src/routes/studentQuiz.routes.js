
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

/**
 * @swagger
 * tags:
 *   name: Student Quizzes
 *   description: Student quiz participation and results
 */

// Only authenticated students can access these routes.
router.use(protect, authorize("student"));

/**
 * @swagger
 * /api/student/quizzes:
 *   get:
 *     summary: Get published quizzes
 *     tags: [Student Quizzes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Published quizzes retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Student access required
 */
router.get("/", getPublishedQuizzesController);

/**
 * @swagger
 * /api/student/quizzes/{quizId}/start:
 *   post:
 *     summary: Start a quiz attempt
 *     tags: [Student Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: quizId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Quiz attempt started successfully
 *       400:
 *         description: Quiz cannot be started
 *       404:
 *         description: Quiz not found
 */
router.post("/:quizId/start", startQuizAttemptController);

/**
 * @swagger
 * /api/student/quizzes/attempts/{attemptId}/submit:
 *   post:
 *     summary: Submit and evaluate quiz attempt
 *     tags: [Student Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attemptId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [answers]
 *             properties:
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [questionId, selectedOptionIndex]
 *                   properties:
 *                     questionId:
 *                       type: string
 *                     selectedOptionIndex:
 *                       type: integer
 *                       minimum: 0
 *                       maximum: 5
 *     responses:
 *       200:
 *         description: Quiz submitted and evaluated successfully
 *       400:
 *         description: Invalid answers or attempt already submitted
 *       404:
 *         description: Quiz attempt not found
 */
router.post(
  "/attempts/:attemptId/submit",
  submitQuizAttemptController
);

/**
 * @swagger
 * /api/student/quizzes/attempts/{attemptId}/result:
 *   get:
 *     summary: Get evaluated quiz result
 *     tags: [Student Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attemptId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Quiz result retrieved successfully
 *       400:
 *         description: Quiz attempt is not evaluated
 *       404:
 *         description: Quiz attempt not found
 */
router.get(
  "/attempts/:attemptId/result",
  getQuizAttemptResultController
);

export default router;


import express from "express";

import {
  getPublishedQuizzesController,
  startQuizAttemptController,
  resumeQuizAttemptController,
  saveQuizAnswerController,
  submitQuizAttemptController,
  getQuizAttemptResultController,
  getStudentQuizHistoryController,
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
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Published quizzes retrieved successfully
 *       400:
 *         description: Invalid pagination parameters
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Student access required
 *       500:
 *         description: Internal server error
 */
router.get("/", getPublishedQuizzesController);
router.get("/history", getStudentQuizHistoryController);
router.get("/attempts/:attemptId", resumeQuizAttemptController);

/**
 * @swagger
 * /api/student/quizzes/{quizId}/start:
 *   post:
 *     summary: Start or resume a quiz attempt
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
 *       200:
 *         description: Quiz attempt started or existing attempt retrieved
 *       400:
 *         description: Quiz cannot be started
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Enrollment required
 *       404:
 *         description: Quiz not found or unavailable
 *       500:
 *         description: Internal server error
 */
router.post("/:quizId/start", startQuizAttemptController);

/**
 * @swagger
 * /api/student/quizzes/attempts/{attemptId}/answers:
 *   put:
 *     summary: Save or update an answer in an active attempt
 *     tags: [Student Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attemptId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [questionId]
 *             properties:
 *               questionId: { type: string }
 *               selectedOptionIndex: { type: integer, minimum: 0 }
 *               selectedOptionIndices:
 *                 type: array
 *                 minItems: 0
 *                 maxItems: 4
 *                 uniqueItems: true
 *                 items: { type: integer, minimum: 0 }
 *     responses:
 *       200: { description: Answer saved }
 *       400: { description: Invalid answer }
 *       401: { description: Authentication required }
 *       403: { description: Student access required }
 *       404: { description: Active attempt not found }
 *       409: { description: Attempt expired }
 */
router.put("/attempts/:attemptId/answers", saveQuizAnswerController);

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
 *             required:
 *               - answers
 *             properties:
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [questionId]
 *                   properties:
 *                     questionId:
 *                       type: string
 *                     selectedOptionIndex:
 *                       type: integer
 *                       minimum: 0
 *                     selectedOptionIndices:
 *                       type: array
 *                       minItems: 0
 *                       maxItems: 4
 *                       uniqueItems: true
 *                       items:
 *                         type: integer
 *                         minimum: 0
 *     responses:
 *       200:
 *         description: Quiz submitted and evaluated successfully
 *       400:
 *         description: Invalid answers or attempt already submitted
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Quiz attempt not found
 *       500:
 *         description: Internal server error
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
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Result is not yet visible
 *       404:
 *         description: Quiz attempt not found
 *       500:
 *         description: Internal server error
 */
router.get(
  "/attempts/:attemptId/result",
  getQuizAttemptResultController
);

export default router;

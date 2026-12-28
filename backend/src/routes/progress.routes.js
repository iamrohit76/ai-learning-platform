
import express from "express";
import { issueCertificate } from "../controllers/certificate.controller.js";

import { protect, authorize } from "../middleware/auth.middleware.js";

import {
  markLessonCompletedController,
  getCourseProgressController,
  getStudentLessonProgressController,
  getStudentProgressDashboardController,
  getStudentLearningHistoryController,
  recordLessonWatchTimeController,
} from "../controllers/progress.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Progress
 *   description: Student learning progress tracking
 */

// All progress routes require student authentication
router.use(protect, authorize("student"));
router.post("/courses/:courseId/certificate", issueCertificate);

/**
 * @swagger
 * /api/progress/dashboard:
 *   get:
 *     summary: Get database-calculated student progress and learning activity
 *     tags: [Progress]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Student progress dashboard retrieved successfully
 */
router.get("/dashboard", getStudentProgressDashboardController);

/**
 * @swagger
 * /api/progress/history:
 *   get:
 *     summary: Get the authenticated student's paginated learning history
 *     tags: [Progress]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *     responses:
 *       200:
 *         description: Learning history retrieved successfully
 */
router.get("/history", getStudentLearningHistoryController);

/**
 * @swagger
 * /api/progress/lessons/{lessonId}/complete:
 *   post:
 *     summary: Mark a lesson as completed
 *     tags: [Progress]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: lessonId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lesson marked as completed
 *       400:
 *         description: Invalid lesson ID
 *       403:
 *         description: Student is not enrolled in this course
 *       404:
 *         description: Lesson not found
 */
router.post(
  "/lessons/:lessonId/complete",
  markLessonCompletedController
);

router.post(
  "/lessons/:lessonId/watch-time",
  recordLessonWatchTimeController
);

/**
 * @swagger
 * /api/progress/courses/{courseId}:
 *   get:
 *     summary: Get course completion progress
 *     tags: [Progress]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Course progress retrieved successfully
 *       403:
 *         description: Student is not enrolled
 *       404:
 *         description: Course not found
 */
router.get(
  "/courses/:courseId",
  getCourseProgressController
);

/**
 * @swagger
 * /api/progress/courses/{courseId}/lessons:
 *   get:
 *     summary: Get individual lesson progress
 *     tags: [Progress]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lesson progress retrieved successfully
 *       403:
 *         description: Student is not enrolled
 *       404:
 *         description: Course not found
 */
router.get(
  "/courses/:courseId/lessons",
  getStudentLessonProgressController
);

export default router;

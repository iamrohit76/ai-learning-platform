
import express from "express";

import { protect, authorize } from "../middleware/auth.middleware.js";

import {
  markLessonCompletedController,
  getCourseProgressController,
  getStudentLessonProgressController,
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

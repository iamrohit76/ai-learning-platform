
import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";

import {
  enrollCourseController,
  getMyEnrollmentsController,
  checkEnrollmentController,
} from "../controllers/enrollment.controller.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Enrollments
 *   description: Student course enrollment management
 */

// All enrollment routes require authentication
router.use(protect);

/**
 * @swagger
 * /api/enrollments:
 *   post:
 *     summary: Enroll student in a course
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courseId]
 *             properties:
 *               courseId:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *     responses:
 *       201:
 *         description: Enrollment successful
 *       400:
 *         description: Invalid course ID or enrollment request
 *       403:
 *         description: Student access required
 *       404:
 *         description: Course not found
 *       409:
 *         description: Already enrolled
 */
router.post(
  "/",
  authorize("student"),
  enrollCourseController
);

/**
 * @swagger
 * /api/enrollments/my-courses:
 *   get:
 *     summary: Get student's enrolled courses
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Enrolled courses retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Student access required
 */
router.get(
  "/my-courses",
  authorize("student"),
  getMyEnrollmentsController
);

/**
 * @swagger
 * /api/enrollments/check/{courseId}:
 *   get:
 *     summary: Check course enrollment status
 *     tags: [Enrollments]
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
 *         description: Enrollment status retrieved successfully
 *       400:
 *         description: Invalid course ID
 *       403:
 *         description: Student access required
 */
router.get(
  "/check/:courseId",
  authorize("student"),
  checkEnrollmentController
);

export default router;

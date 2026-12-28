import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import {
  getInstructorCourseAnalyticsController,
  getInstructorCourseStudentsController,
  getInstructorStudentProgressController,
  getInstructorOverviewController,
} from "../controllers/instructorAnalytics.controller.js";

const router = express.Router();
router.use(protect, authorize("instructor"));

router.get("/overview", getInstructorOverviewController);
router.get("/courses/:courseId", getInstructorCourseAnalyticsController);
router.get("/courses/:courseId/students", getInstructorCourseStudentsController);
/**
 * @swagger
 * /api/instructor/analytics/courses/{courseId}/students/{studentId}:
 *   get:
 *     summary: Get lesson completion details for a student enrolled in an owned course
 *     tags: [Instructor Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Student lesson progress retrieved successfully
 *       404:
 *         description: Course is not owned by the instructor or student is not enrolled
 */
router.get(
  "/courses/:courseId/students/:studentId",
  getInstructorStudentProgressController
);

export default router;

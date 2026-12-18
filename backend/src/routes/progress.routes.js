
import express from "express";

import { protect, authorize } from "../middleware/auth.middleware.js";

import {
  markLessonCompletedController,
  getCourseProgressController,
  getStudentLessonProgressController,
} from "../controllers/progress.controller.js";

const router = express.Router();

// All progress routes require student authentication
router.use(protect, authorize("student"));

// Mark lesson as completed
router.post(
  "/lessons/:lessonId/complete",
  markLessonCompletedController
);

// Get course completion percentage
router.get(
  "/courses/:courseId",
  getCourseProgressController
);

// Get individual lesson progress
router.get(
  "/courses/:courseId/lessons",
  getStudentLessonProgressController
);

export default router;

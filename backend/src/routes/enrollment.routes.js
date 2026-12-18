
import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";

import {
  enrollCourseController,
  getMyEnrollmentsController,
  checkEnrollmentController,
} from "../controllers/enrollment.controller.js";

const router = express.Router();

// All enrollment routes require authentication
router.use(protect);

// Student enrollment APIs
router.post(
  "/",
  authorize("student"),
  enrollCourseController
);

router.get(
  "/my-courses",
  authorize("student"),
  getMyEnrollmentsController
);

router.get(
  "/check/:courseId",
  authorize("student"),
  checkEnrollmentController
);

export default router;

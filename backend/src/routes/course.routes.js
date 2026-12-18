
import express from "express";

import {
  createCourseController,
  getCoursesController,
  getCourseByIdController,
  updateCourseController,
  deleteCourseController,
} from "../controllers/course.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// All course routes require authentication.
router.use(protect);

// STUDENT, INSTRUCTOR AND ADMIN CAN VIEW COURSES
router.get("/", getCoursesController);
router.get("/:id", getCourseByIdController);

// ONLY INSTRUCTORS AND ADMINS CAN MANAGE COURSES
router.post(
  "/",
  authorize("instructor", "admin"),
  createCourseController
);

router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateCourseController
);

router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteCourseController
);

export default router;

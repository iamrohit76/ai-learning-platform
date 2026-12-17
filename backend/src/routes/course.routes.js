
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

// Only authenticated instructors and admins can manage courses.
router.use(protect, authorize("instructor", "admin"));

router.post("/", createCourseController);

router.get("/", getCoursesController);

router.get("/:id", getCourseByIdController);

router.patch("/:id", updateCourseController);

router.delete("/:id", deleteCourseController);

export default router;

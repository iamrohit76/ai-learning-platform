
import express from "express";

import {
  createLessonController,
  getLessonsByModuleController,
  getLessonByIdController,
  updateLessonController,
  deleteLessonController,
} from "../controllers/lesson.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

// VIEW LESSONS: STUDENT, INSTRUCTOR, ADMIN
router.get(
  "/modules/:moduleId",
  authorize("student", "instructor", "admin"),
  getLessonsByModuleController
);

router.get(
  "/:id",
  authorize("student", "instructor", "admin"),
  getLessonByIdController
);

// MANAGE LESSONS: INSTRUCTOR, ADMIN
router.post(
  "/modules/:moduleId",
  authorize("instructor", "admin"),
  createLessonController
);

router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateLessonController
);

router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteLessonController
);

export default router;

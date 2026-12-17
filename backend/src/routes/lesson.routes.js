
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

router.use(protect, authorize("instructor", "admin"));

// Create lesson inside a module
router.post(
  "/modules/:moduleId",
  createLessonController
);

// Get all lessons of a module
router.get(
  "/modules/:moduleId",
  getLessonsByModuleController
);

// Get lesson by ID
router.get("/:id", getLessonByIdController);

// Update lesson
router.patch("/:id", updateLessonController);

// Delete lesson
router.delete("/:id", deleteLessonController);

export default router;

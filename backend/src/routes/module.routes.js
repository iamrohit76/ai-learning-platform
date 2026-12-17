
import express from "express";

import {
  createModuleController,
  getModulesByCourseController,
  getModuleByIdController,
  updateModuleController,
  deleteModuleController,
} from "../controllers/module.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect, authorize("instructor", "admin"));

// Create module inside a course
router.post(
  "/courses/:courseId",
  createModuleController
);

// Get all modules of a course
router.get(
  "/courses/:courseId",
  getModulesByCourseController
);

// Get module by ID
router.get("/:id", getModuleByIdController);

// Update module
router.patch("/:id", updateModuleController);

// Delete module
router.delete("/:id", deleteModuleController);

export default router;

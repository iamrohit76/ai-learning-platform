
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

router.use(protect);

// VIEW MODULES
router.get(
  "/courses/:courseId",
  authorize("student", "instructor", "admin"),
  getModulesByCourseController
);

router.get(
  "/:id",
  authorize("student", "instructor", "admin"),
  getModuleByIdController
);

// MANAGE MODULES
router.post(
  "/courses/:courseId",
  authorize("instructor", "admin"),
  createModuleController
);

router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateModuleController
);

router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteModuleController
);

export default router;

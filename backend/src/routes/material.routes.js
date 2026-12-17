
import express from "express";

import {
  createMaterialController,
  getMaterialsByCourseController,
  deleteMaterialController,
} from "../controllers/material.controller.js";

import upload, {
  validateUploadedFile,
} from "../middleware/upload.middleware.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect, authorize("instructor", "admin"));

// Upload learning material
router.post(
  "/",
  upload.single("file"),
  validateUploadedFile,
  createMaterialController
);

// Get all materials of a course
router.get(
  "/course/:courseId",
  getMaterialsByCourseController
);

// Delete learning material
router.delete(
  "/:id",
  deleteMaterialController
);

export default router;

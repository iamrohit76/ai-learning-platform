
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

/**
 * @swagger
 * tags:
 *   name: Materials
 *   description: Course learning material management
 */

router.use(protect, authorize("instructor", "admin"));

/**
 * @swagger
 * /api/materials:
 *   post:
 *     summary: Upload learning material
 *     tags: [Materials]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               course:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *               lesson:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439012
 *               title:
 *                 type: string
 *                 example: Java Programming Notes
 *     responses:
 *       201:
 *         description: Material uploaded successfully
 *       400:
 *         description: Invalid file or request
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/",
  upload.single("file"),
  validateUploadedFile,
  createMaterialController
);

/**
 * @swagger
 * /api/materials/course/{courseId}:
 *   get:
 *     summary: Get all materials of a course
 *     tags: [Materials]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Course materials retrieved successfully
 *       404:
 *         description: Course not found
 */
router.get(
  "/course/:courseId",
  getMaterialsByCourseController
);

/**
 * @swagger
 * /api/materials/{id}:
 *   delete:
 *     summary: Delete learning material
 *     tags: [Materials]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Material deleted successfully
 *       404:
 *         description: Material not found
 */
router.delete(
  "/:id",
  deleteMaterialController
);

export default router;

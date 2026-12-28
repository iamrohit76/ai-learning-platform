
import express from "express";

import {
  createMaterialController,
  updateMaterialController,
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

router.use(protect);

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
  authorize("instructor", "admin"),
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
  authorize("student", "instructor", "admin"),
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
  authorize("instructor", "admin"),
  deleteMaterialController
);

/**
 * @swagger
 * /api/materials/{id}:
 *   patch:
 *     summary: Update material details or student visibility
 *     tags: [Materials]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               isPublished:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Learning material updated successfully
 *       403:
 *         description: Not authorized to manage this course
 *       404:
 *         description: Learning material not found
 */
router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateMaterialController
);

export default router;

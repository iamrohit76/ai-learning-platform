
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

/**
 * @swagger
 * tags:
 *   name: Modules
 *   description: Course module management
 */

router.use(protect);

/**
 * @swagger
 * /api/modules/courses/{courseId}:
 *   get:
 *     summary: Get modules by course
 *     tags: [Modules]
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
 *         description: Modules retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Course not found
 */
router.get(
  "/courses/:courseId",
  authorize("student", "instructor", "admin"),
  getModulesByCourseController
);

/**
 * @swagger
 * /api/modules/{id}:
 *   get:
 *     summary: Get module by ID
 *     tags: [Modules]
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
 *         description: Module retrieved successfully
 *       404:
 *         description: Module not found
 */
router.get(
  "/:id",
  authorize("student", "instructor", "admin"),
  getModuleByIdController
);

/**
 * @swagger
 * /api/modules/courses/{courseId}:
 *   post:
 *     summary: Create a module in a course
 *     tags: [Modules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, order]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Introduction to Java
 *               description:
 *                 type: string
 *                 example: Java fundamentals and basics
 *               order:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Module created successfully
 *       400:
 *         description: Invalid module data
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/courses/:courseId",
  authorize("instructor", "admin"),
  createModuleController
);

/**
 * @swagger
 * /api/modules/{id}:
 *   patch:
 *     summary: Update a module
 *     tags: [Modules]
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
 *               order:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Module updated successfully
 *       400:
 *         description: Invalid module data
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Module not found
 */
router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateModuleController
);

/**
 * @swagger
 * /api/modules/{id}:
 *   delete:
 *     summary: Delete a module
 *     tags: [Modules]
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
 *         description: Module deleted successfully
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Module not found
 */
router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteModuleController
);

export default router;

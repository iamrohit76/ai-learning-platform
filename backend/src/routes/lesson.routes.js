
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

/**
 * @swagger
 * tags:
 *   name: Lessons
 *   description: Lesson creation and learning content management
 */

router.use(protect);

/**
 * @swagger
 * /api/lessons/modules/{moduleId}:
 *   get:
 *     summary: Get lessons by module
 *     tags: [Lessons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: moduleId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lessons retrieved successfully
 *       404:
 *         description: Module not found
 */
router.get(
  "/modules/:moduleId",
  authorize("student", "instructor", "admin"),
  getLessonsByModuleController
);

/**
 * @swagger
 * /api/lessons/{id}:
 *   get:
 *     summary: Get lesson by ID
 *     tags: [Lessons]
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
 *         description: Lesson retrieved successfully
 *       404:
 *         description: Lesson not found
 */
router.get(
  "/:id",
  authorize("student", "instructor", "admin"),
  getLessonByIdController
);

/**
 * @swagger
 * /api/lessons/modules/{moduleId}:
 *   post:
 *     summary: Create a lesson
 *     tags: [Lessons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: moduleId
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
 *                 example: Introduction to Variables
 *               description:
 *                 type: string
 *                 example: Learn variables and data types.
 *               content:
 *                 type: string
 *                 example: Variables are containers for storing data.
 *               videoUrl:
 *                 type: string
 *                 example: https://example.com/video
 *               duration:
 *                 type: integer
 *                 example: 15
 *               order:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Lesson created successfully
 *       400:
 *         description: Invalid lesson data
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/modules/:moduleId",
  authorize("instructor", "admin"),
  createLessonController
);

/**
 * @swagger
 * /api/lessons/{id}:
 *   patch:
 *     summary: Update a lesson
 *     tags: [Lessons]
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
 *               content:
 *                 type: string
 *               videoUrl:
 *                 type: string
 *               duration:
 *                 type: integer
 *               order:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Lesson updated successfully
 *       400:
 *         description: Invalid lesson data
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Lesson not found
 */
router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateLessonController
);

/**
 * @swagger
 * /api/lessons/{id}:
 *   delete:
 *     summary: Delete a lesson
 *     tags: [Lessons]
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
 *         description: Lesson deleted successfully
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Lesson not found
 */
router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteLessonController
);

export default router;

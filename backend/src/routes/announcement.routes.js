
import express from "express";

import {
  createAnnouncementController,
  getInstructorAnnouncementsController,
  getPlatformAnnouncementsController,
  getStudentCourseAnnouncementsController,
  updateAnnouncementController,
  deleteAnnouncementController,
  updateAnnouncementStatusController,
} from "../controllers/announcement.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Announcements
 *   description: Course announcement management
 */

// All announcement routes require authentication
router.use(protect);

/**
 * @swagger
 * /api/announcements:
 *   post:
 *     summary: Create an announcement
 *     tags: [Announcements]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - message
 *               - courseId
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 150
 *                 example: New Course Announcement
 *               message:
 *                 type: string
 *                 minLength: 5
 *                 maxLength: 5000
 *                 example: A new lesson has been added.
 *               courseId:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *     responses:
 *       201:
 *         description: Announcement created successfully
 *       400:
 *         description: Invalid announcement data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/",
  authorize("instructor", "admin"),
  createAnnouncementController
);

/**
 * @swagger
 * /api/announcements:
 *   get:
 *     summary: Get instructor or admin announcements
 *     tags: [Announcements]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Announcements retrieved successfully
 *       400:
 *         description: Invalid pagination values
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Instructor or admin access required
 */
router.get(
  "/",
  authorize("instructor", "admin"),
  getInstructorAnnouncementsController
);

/**
 * @swagger
 * /api/announcements/{id}:
 *   patch:
 *     summary: Update a draft announcement
 *     tags: [Announcements]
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
 *             minProperties: 1
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 150
 *               message:
 *                 type: string
 *                 minLength: 5
 *                 maxLength: 5000
 *     responses:
 *       200:
 *         description: Announcement updated successfully
 *       400:
 *         description: Invalid update data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Announcement not found
 */
router.patch(
  "/:id",
  authorize("instructor", "admin"),
  updateAnnouncementController
);

/**
 * @swagger
 * /api/announcements/{id}/status:
 *   patch:
 *     summary: Publish or archive an announcement
 *     tags: [Announcements]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [published, archived]
 *     responses:
 *       200:
 *         description: Announcement status updated successfully
 *       400:
 *         description: Invalid announcement status
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Announcement not found
 */
router.patch(
  "/:id/status",
  authorize("instructor", "admin"),
  updateAnnouncementStatusController
);

/**
 * @swagger
 * /api/announcements/course/{courseId}:
 *   get:
 *     summary: Get announcements for an enrolled course
 *     tags: [Announcements]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: Course announcements retrieved successfully
 *       400:
 *         description: Invalid course ID or pagination
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Student enrollment required
 */
router.get(
  "/platform",
  authorize("student", "instructor", "admin"),
  getPlatformAnnouncementsController
);

router.get(
  "/course/:courseId",
  authorize("student"),
  getStudentCourseAnnouncementsController
);

router.delete(
  "/:id",
  authorize("instructor", "admin"),
  deleteAnnouncementController
);

export default router;

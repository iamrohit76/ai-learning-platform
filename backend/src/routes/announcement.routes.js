
import express from "express";

import {
  createAnnouncementController,
  getInstructorAnnouncementsController,
  getStudentCourseAnnouncementsController,
  updateAnnouncementController,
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
 *             properties:
 *               title:
 *                 type: string
 *                 example: New Course Announcement
 *               message:
 *                 type: string
 *                 example: A new lesson has been added.
 *               course:
 *                 type: string
 *                 example: 507f1f77bcf86cd799439011
 *     responses:
 *       201:
 *         description: Announcement created successfully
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
 *     summary: Get instructor announcements
 *     tags: [Announcements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Announcements retrieved successfully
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
 *     summary: Update an announcement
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
 *             properties:
 *               title:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       200:
 *         description: Announcement updated successfully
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
 *     summary: Update announcement status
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
 *     responses:
 *       200:
 *         description: Announcement status updated successfully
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
 *     responses:
 *       200:
 *         description: Course announcements retrieved successfully
 *       403:
 *         description: Student enrollment required
 *       404:
 *         description: Course not found
 */
router.get(
  "/course/:courseId",
  authorize("student"),
  getStudentCourseAnnouncementsController
);

export default router;


import express from "express";

import {
  createNotificationController,
  getUserNotificationsController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  deleteNotificationController,
} from "../controllers/notification.controller.js";

import {
  protect,
  authorize,
} from "../middleware/auth.middleware.js";

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Notifications
 *   description: User notification management
 */

// All notification routes require authentication
router.use(protect);

/**
 * @swagger
 * /api/notifications:
 *   post:
 *     summary: Create a notification
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - recipient
 *               - title
 *               - message
 *             properties:
 *               recipient:
 *                 type: string
 *                 example: 65a123456789abcdef123456
 *               title:
 *                 type: string
 *                 maxLength: 150
 *                 example: New course available
 *               message:
 *                 type: string
 *                 maxLength: 1000
 *                 example: A new Java course has been published.
 *               type:
 *                 type: string
 *                 enum: [course, quiz, announcement, system, general]
 *                 default: general
 *               relatedId:
 *                 type: string
 *                 nullable: true
 *               relatedModel:
 *                 type: string
 *                 enum: [Course, Quiz, Announcement]
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Notification created successfully
 *       400:
 *         description: Invalid notification data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Instructor or admin access required
 */
router.post(
  "/",
  authorize("instructor", "admin"),
  createNotificationController
);

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     summary: Get logged-in user's notifications
 *     tags: [Notifications]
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
 *         description: Notifications retrieved successfully
 *       400:
 *         description: Invalid pagination values
 *       401:
 *         description: Unauthorized
 */
router.get("/", getUserNotificationsController);

/**
 * @swagger
 * /api/notifications/read-all:
 *   patch:
 *     summary: Mark all notifications as read
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 *       401:
 *         description: Unauthorized
 */
router.patch(
  "/read-all",
  markAllNotificationsAsReadController
);

/**
 * @swagger
 * /api/notifications/{id}/read:
 *   patch:
 *     summary: Mark one notification as read
 *     tags: [Notifications]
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
 *         description: Notification marked as read
 *       400:
 *         description: Invalid notification ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Notification not found
 */
router.patch(
  "/:id/read",
  markNotificationAsReadController
);

/**
 * @swagger
 * /api/notifications/{id}:
 *   delete:
 *     summary: Delete one notification
 *     tags: [Notifications]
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
 *         description: Notification deleted successfully
 *       400:
 *         description: Invalid notification ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Notification not found
 */
router.delete("/:id", deleteNotificationController);

export default router;

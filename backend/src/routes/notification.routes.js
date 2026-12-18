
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

// All notification routes require authentication
router.use(protect);

// Only instructors and admins can create notifications
router.post(
  "/",
  authorize("instructor", "admin"),
  createNotificationController
);

// Get logged-in user's notifications
router.get("/", getUserNotificationsController);

// Mark all notifications as read
router.patch(
  "/read-all",
  markAllNotificationsAsReadController
);

// Mark one notification as read
router.patch(
  "/:id/read",
  markNotificationAsReadController
);

// Delete one notification
router.delete("/:id", deleteNotificationController);

export default router;

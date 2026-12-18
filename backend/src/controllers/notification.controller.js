
import mongoose from "mongoose";

import {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../services/notification.service.js";

// CREATE NOTIFICATION
export const createNotificationController = async (
  req,
  res,
  next
) => {
  try {
    const {
      recipient,
      title,
      message,
      type,
      relatedId,
      relatedModel,
    } = req.body;

    if (
      !recipient ||
      !mongoose.isValidObjectId(recipient) ||
      !title?.trim() ||
      !message?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Recipient, title and message are required.",
      });
    }

    const notification = await createNotification({
      recipient,
      sender: req.user.id,
      title,
      message,
      type,
      relatedId,
      relatedModel,
    });

    return res.status(201).json({
      success: true,
      message: "Notification created successfully.",
      data: { notification },
    });
  } catch (error) {
    next(error);
  }
};

// GET USER NOTIFICATIONS
export const getUserNotificationsController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const result = await getUserNotifications({
      userId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// MARK ONE NOTIFICATION AS READ
export const markNotificationAsReadController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const notification = await markNotificationAsRead({
      notificationId: id,
      userId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      data: { notification },
    });
  } catch (error) {
    next(error);
  }
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsAsReadController = async (
  req,
  res,
  next
) => {
  try {
    const result = await markAllNotificationsAsRead({
      userId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE NOTIFICATION
export const deleteNotificationController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    await deleteNotification({
      notificationId: id,
      userId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

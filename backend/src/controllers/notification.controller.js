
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
      type = "general",
      relatedId = null,
      relatedModel = null,
    } = req.body;

    const allowedTypes = [
      "course",
      "quiz",
      "announcement",
      "system",
      "general",
    ];

    const allowedModels = [
      "Course",
      "Quiz",
      "Announcement",
    ];

    if (
      !recipient ||
      !mongoose.isValidObjectId(recipient)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid recipient ID is required.",
      });
    }

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must not exceed 150 characters.",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required and must not exceed 1000 characters.",
      });
    }

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification type.",
      });
    }

    if (
      relatedId &&
      !mongoose.isValidObjectId(relatedId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid related resource ID.",
      });
    }

    if (
      (relatedId && !relatedModel) ||
      (!relatedId && relatedModel)
    ) {
      return res.status(400).json({
        success: false,
        message: "Related ID and related model must be provided together.",
      });
    }

    if (
      relatedModel &&
      !allowedModels.includes(relatedModel)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid related resource model.",
      });
    }

    const notification = await createNotification({
      recipient,
      sender: req.user.id,
      title: title.trim(),
      message: message.trim(),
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
    return next(error);
  }
};

// GET USER NOTIFICATIONS
export const getUserNotificationsController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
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
    return next(error);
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
    return next(error);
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
    return next(error);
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
    return next(error);
  }
};

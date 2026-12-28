
import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";

// VALIDATE PAGINATION
const validatePagination = (page, limit) => {
  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 50
  ) {
    const error = new Error(
      "Page must be positive and limit must be between 1 and 50."
    );

    error.statusCode = 400;
    throw error;
  }
};

// CREATE NOTIFICATION
export const createNotification = async ({
  recipient,
  sender = null,
  title,
  message,
  type = "general",
  relatedId = null,
  relatedModel = null,
}) => {
  // Save notification in MongoDB first
  const notification = await Notification.create({
    recipient,
    sender,
    title,
    message,
    type,
    relatedId,
    relatedModel,
  });

  // Emit real-time notification
  try {
    emitNotificationToUser(
      recipient.toString(),
      notification
    );
  } catch (error) {
    // Notification is already saved.
    console.error(
      "Real-time notification delivery failed:",
      error.message
    );
  }

  return notification;
};

// GET USER NOTIFICATIONS
export const getUserNotifications = async ({
  userId,
  page = 1,
  limit = 10,
}) => {
  validatePagination(page, limit);

  const skip = (page - 1) * limit;

  const [
    notifications,
    total,
    unreadCount,
  ] = await Promise.all([
    Notification.find({ recipient: userId })
      .populate("sender", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Notification.countDocuments({
      recipient: userId,
    }),

    Notification.countDocuments({
      recipient: userId,
      isRead: false,
    }),
  ]);

  return {
    notifications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
    unreadCount,
  };
};

// MARK ONE NOTIFICATION AS READ
export const markNotificationAsRead = async ({
  notificationId,
  userId,
}) => {
  const notification = await Notification.findOne({
    _id: notificationId,
    recipient: userId,
  });

  if (!notification) {
    const error = new Error("Notification not found.");
    error.statusCode = 404;
    throw error;
  }

  // Preserve the original read timestamp
  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();

    await notification.save();
  }

  return notification;
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsAsRead = async ({
  userId,
}) => {
  const result = await Notification.updateMany(
    {
      recipient: userId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

// DELETE NOTIFICATION
export const deleteNotification = async ({
  notificationId,
  userId,
}) => {
  const notification = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
  });

  if (!notification) {
    const error = new Error("Notification not found.");
    error.statusCode = 404;
    throw error;
  }

  return notification;
};

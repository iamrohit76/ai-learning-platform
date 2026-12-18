
import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";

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
  // First save notification in MongoDB
  const notification = await Notification.create({
    recipient,
    sender,
    title,
    message,
    type,
    relatedId,
    relatedModel,
  });

  // Then emit real-time notification
  emitNotificationToUser(recipient.toString(), notification);

  return notification;
};

// GET USER NOTIFICATIONS
export const getUserNotifications = async ({
  userId,
  page = 1,
  limit = 10,
}) => {
  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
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
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipient: userId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!notification) {
    const error = new Error("Notification not found.");
    error.statusCode = 404;
    throw error;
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

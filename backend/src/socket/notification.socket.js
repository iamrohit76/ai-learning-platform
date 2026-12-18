
import { getIO } from "./socket.js";

export const emitNotificationToUser = (userId, notification) => {
  try {
    const io = getIO();

    const notificationPayload = {
      _id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      relatedId: notification.relatedId,
      relatedModel: notification.relatedModel,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    };

    io.to(`user_${userId}`).emit(
      "notification:new",
      notificationPayload
    );

    return true;
  } catch (error) {
    // Notification is already stored in MongoDB.
    // A socket failure must not interrupt the main operation.
    console.error("Real-time notification delivery failed:", error.message);
    return false;
  }
};

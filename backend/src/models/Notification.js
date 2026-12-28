
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Notification recipient is required"],
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    title: {
      type: String,
      required: [true, "Notification title is required"],
      trim: true,
      minlength: [2, "Notification title must contain at least 2 characters"],
      maxlength: [150, "Notification title cannot exceed 150 characters"],
    },

    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      minlength: [2, "Notification message must contain at least 2 characters"],
      maxlength: [1000, "Notification message cannot exceed 1000 characters"],
    },

    type: {
      type: String,
      enum: {
        values: [
          "course",
          "quiz",
          "announcement",
          "system",
          "general",
          "gamification",
        ],
        message: "Invalid notification type",
      },
      default: "general",
      required: true,
    },

    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      refPath: "relatedModel",
    },

    relatedModel: {
      type: String,
      enum: {
        values: ["Course", "Quiz", "QuizAttempt", "Announcement", "Report", "AIQuestionDraft"],
        message: "Invalid related model",
      },
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
      required: true,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Validate notification consistency
notificationSchema.pre("validate", function () {
  if (this.isRead && !this.readAt) {
    this.readAt = new Date();
  }

  if (!this.isRead && this.readAt) {
    this.readAt = null;
  }

  if (
    (this.relatedId && !this.relatedModel) ||
    (!this.relatedId && this.relatedModel)
  ) {
    this.invalidate(
      "relatedModel",
      "Related ID and related model must be provided together."
    );
  }
});

// Notification retrieval and unread count
notificationSchema.index({
  recipient: 1,
  isRead: 1,
  createdAt: -1,
});

// Recent notifications for a user
notificationSchema.index({
  recipient: 1,
  createdAt: -1,
});

notificationSchema.index(
  { recipient: 1, relatedId: 1, relatedModel: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { relatedModel: "QuizAttempt" },
  }
);

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;

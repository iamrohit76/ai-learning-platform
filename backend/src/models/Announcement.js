
import mongoose from "mongoose";

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Announcement title is required"],
      trim: true,
      minlength: [3, "Title must contain at least 3 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },

    message: {
      type: String,
      required: [true, "Announcement message is required"],
      trim: true,
      minlength: [5, "Message must contain at least 5 characters"],
      maxlength: [5000, "Message cannot exceed 5000 characters"],
    },

    targetAudience: {
      type: String,
      enum: {
        values: ["course", "students", "instructors", "everyone"],
        message: "Invalid target audience",
      },
      default: "course",
      required: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Instructor reference is required"],
    },

    status: {
      type: String,
      enum: {
        values: ["draft", "published", "archived"],
        message: "Invalid announcement status",
      },
      default: "draft",
      required: true,
    },

    publishedAt: {
      type: Date,
      default: null,
    },

    notificationsSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Maintain publication timestamp and audience consistency
announcementSchema.pre("validate", function () {
  if (this.targetAudience === "course" && !this.course) {
    this.invalidate(
      "course",
      "Course reference is required for course announcements."
    );
  }

  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  if (this.status === "draft") {
    this.publishedAt = null;
  }

  // Archived announcements retain their original publication date
});

// Course announcement retrieval
announcementSchema.index({
  course: 1,
  status: 1,
  publishedAt: -1,
});

// Audience announcement retrieval
announcementSchema.index({
  targetAudience: 1,
  status: 1,
  publishedAt: -1,
});

// Instructor announcement retrieval
announcementSchema.index({
  instructor: 1,
  createdAt: -1,
});

const Announcement = mongoose.model(
  "Announcement",
  announcementSchema
);

export default Announcement;

import mongoose from "mongoose";

const moderationHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "dismissed"],
      required: true,
    },
    resolutionAction: {
      type: String,
      enum: [
        "none",
        "content_unpublished",
        "content_archived",
        "user_warned",
        "user_suspended",
        "dismissed",
      ],
      default: "none",
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    performedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ["course", "lesson", "material", "quiz", "user"],
      required: [true, "Report target type is required"],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Report target ID is required"],
    },
    targetTitle: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Reporter reference is required"],
    },
    reason: {
      type: String,
      enum: [
        "inappropriate_content",
        "copyright",
        "inaccurate_info",
        "spam",
        "broken_content",
        "harassment",
        "other",
      ],
      required: [true, "Report reason is required"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Report description cannot exceed 2000 characters"],
      default: "",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "dismissed"],
      default: "open",
      required: true,
    },
    resolutionAction: {
      type: String,
      enum: [
        "none",
        "content_unpublished",
        "content_archived",
        "user_warned",
        "user_suspended",
        "dismissed",
      ],
      default: "none",
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    history: {
      type: [moderationHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ status: 1, priority: -1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ reportedBy: 1, createdAt: -1 });

const Report = mongoose.model("Report", reportSchema);

export default Report;

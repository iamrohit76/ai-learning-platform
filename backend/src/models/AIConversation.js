
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LearningMaterial",
      default: null,
    },

    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  }
);

const aiConversationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "New AI Conversation",
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

aiConversationSchema.index({
  student: 1,
  updatedAt: -1,
});

const AIConversation = mongoose.model(
  "AIConversation",
  aiConversationSchema
);

export default AIConversation;

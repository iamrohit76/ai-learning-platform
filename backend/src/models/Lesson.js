
import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      minlength: [3, "Lesson title must contain at least 3 characters"],
      maxlength: [150, "Lesson title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Lesson description cannot exceed 2000 characters"],
      default: "",
    },

    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: [true, "Module reference is required"],
    },

    content: {
      type: String,
      trim: true,
      default: "",
    },

    videoUrl: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => {
          if (!value) return true;

          try {
            const url = new URL(value);
            return (
              url.protocol === "http:" ||
              url.protocol === "https:"
            );
          } catch {
            return false;
          }
        },
        message: "Video URL must be a valid HTTP or HTTPS URL",
      },
    },

    duration: {
      type: Number,
      default: 0,
      min: [0, "Lesson duration cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Lesson duration must be a valid number",
      },
    },

    order: {
      type: Number,
      required: [true, "Lesson order is required"],
      min: [1, "Lesson order must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Lesson order must be an integer",
      },
    },

    isPublished: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate lesson positions within the same module
lessonSchema.index(
  { module: 1, order: 1 },
  { unique: true }
);

// Efficiently retrieve published lessons in module order
lessonSchema.index({
  module: 1,
  isPublished: 1,
  order: 1,
});

const Lesson = mongoose.model("Lesson", lessonSchema);

export default Lesson;

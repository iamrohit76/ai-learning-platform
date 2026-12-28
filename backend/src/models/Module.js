
import mongoose from "mongoose";

const moduleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Module title is required"],
      trim: true,
      minlength: [3, "Module title must contain at least 3 characters"],
      maxlength: [150, "Module title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Module description cannot exceed 1000 characters"],
      default: "",
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
    },

    order: {
      type: Number,
      required: [true, "Module order is required"],
      min: [1, "Module order must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Module order must be an integer",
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

// Prevent duplicate module positions within the same course
moduleSchema.index(
  { course: 1, order: 1 },
  { unique: true }
);

// Efficiently retrieve published modules in course order
moduleSchema.index({
  course: 1,
  isPublished: 1,
  order: 1,
});

const Module = mongoose.model("Module", moduleSchema);

export default Module;

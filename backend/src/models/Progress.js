
import mongoose from "mongoose";

const progressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
    },

    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: [true, "Module reference is required"],
    },

    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      required: [true, "Lesson reference is required"],
    },

    isCompleted: {
      type: Boolean,
      default: false,
      required: true,
    },

    watchedSeconds: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Watched time must be a whole number of seconds.",
      },
    },

    completedAt: {
      type: Date,
      default: null,
    },

    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Keep completion timestamp consistent with completion status
progressSchema.pre("validate", function () {
  if (this.isCompleted && !this.completedAt) {
    this.completedAt = new Date();
  }

  if (!this.isCompleted) {
    this.completedAt = null;
  }
});

// One progress record per student per lesson
progressSchema.index(
  { student: 1, lesson: 1 },
  { unique: true }
);

// Efficient student progress lookup by course
progressSchema.index({
  student: 1,
  course: 1,
});

// Efficient filtering of completed and incomplete lessons
progressSchema.index({
  student: 1,
  course: 1,
  isCompleted: 1,
});

progressSchema.index({
  lastAccessedAt: 1,
  student: 1,
});

progressSchema.index({
  student: 1,
  lastAccessedAt: -1,
});

const Progress = mongoose.model("Progress", progressSchema);

export default Progress;

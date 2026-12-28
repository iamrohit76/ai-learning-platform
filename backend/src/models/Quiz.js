
import mongoose from "mongoose";

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      minlength: [3, "Quiz title must contain at least 3 characters"],
      maxlength: [150, "Quiz title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Quiz description cannot exceed 1000 characters"],
      default: "",
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: [3000, "Quiz instructions cannot exceed 3000 characters"],
      default: "",
    },

    maxAttempts: {
      type: Number,
      default: null,
      min: [1, "Maximum attempts must be at least 1"],
      validate: {
        validator: (value) =>
          value === null ||
          (Number.isInteger(value) && Number.isFinite(value)),
        message: "Maximum attempts must be a positive integer or unlimited.",
      },
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Quiz instructor is required"],
    },

    duration: {
      type: Number,
      required: [true, "Quiz duration is required"],
      min: [1, "Quiz duration must be at least 1 minute"],
      validate: {
        validator: (value) =>
          Number.isFinite(value) && Number.isInteger(value),
        message: "Quiz duration must be a positive integer.",
      },
    },

    totalMarks: {
      type: Number,
      required: [true, "Total marks are required"],
      min: [1, "Total marks must be at least 1"],
      validate: {
        validator: (value) =>
          Number.isFinite(value) && Number.isInteger(value),
        message: "Total marks must be a positive integer.",
      },
    },

    passingMarks: {
      type: Number,
      required: [true, "Passing marks are required"],
      min: [0, "Passing marks cannot be negative"],
      validate: {
        validator: function (value) {
          return (
            Number.isFinite(value) &&
            Number.isInteger(value) &&
            value <= this.totalMarks
          );
        },
        message:
          "Passing marks must be an integer and cannot exceed total marks.",
      },
    },

    startDate: {
      type: Date,
      default: null,
    },

    endDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: {
        values: ["draft", "published", "archived"],
        message: "Invalid quiz status",
      },
      default: "draft",
      required: true,
    },

    shuffleQuestions: {
      type: Boolean,
      default: false,
      required: true,
    },

    showResultImmediately: {
      type: Boolean,
      default: true,
      required: true,
    },

    negativeMarking: {
      type: Boolean,
      default: false,
      required: true,
    },

    negativeMarksPerWrongAnswer: {
      type: Number,
      default: 0,
      min: [0, "Negative marking deduction cannot be negative"],
      validate: {
        validator: function (value) {
          if (!Number.isFinite(value)) return false;

          if (!this.negativeMarking) {
            return value === 0;
          }

          return value > 0;
        },
        message:
          "Negative marks must be greater than zero when negative marking is enabled, and zero when disabled.",
      },
    },

    rewardXP: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    rewardPoints: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    passBonusXP: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    passBonusPoints: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    highScoreThreshold: {
      type: Number,
      default: 90,
      min: 0,
      max: 100,
    },

    highScoreBonusXP: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    highScoreBonusPoints: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
  },
  {
    timestamps: true,
  }
);

// Validate date relationship at document level
quizSchema.pre("validate", function () {
  if (
    this.startDate &&
    this.endDate &&
    this.endDate <= this.startDate
  ) {
    this.invalidate(
      "endDate",
      "End date must be later than start date."
    );
  }
});

// Indexes
quizSchema.index({ instructor: 1, createdAt: -1 });
quizSchema.index({ course: 1, status: 1 });

const Quiz = mongoose.model("Quiz", quizSchema);

export default Quiz;

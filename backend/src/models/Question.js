
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: [true, "Quiz reference is required"],
    },

    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
      minlength: [3, "Question must contain at least 3 characters"],
      maxlength: [2000, "Question cannot exceed 2000 characters"],
    },

    // Topic for topic-wise student performance analytics
    topic: {
      type: String,
      trim: true,
      minlength: [2, "Topic must contain at least 2 characters"],
      maxlength: [100, "Topic cannot exceed 100 characters"],
      default: "",
    },

    questionType: {
      type: String,
      enum: ["mcq", "multiple_select", "true_false"],
      default: "mcq",
      required: true,
    },

    options: {
      type: [
        {
          text: {
            type: String,
            required: [true, "Option text is required"],
            trim: true,
          },
        },
      ],
      required: [true, "Question options are required"],
      validate: {
        validator: function (options) {
          if (
            this.questionType === "mcq" ||
            this.questionType === "multiple_select"
          ) {
            return options.length === 4;
          }

          if (this.questionType === "true_false") {
            return options.length === 2;
          }

          return false;
        },
        message:
          "MCQ and multiple-select questions must have exactly 4 options; true/false questions must have exactly 2 options.",
      },
    },

    correctOptionIndex: {
      type: Number,
      required: function () {
        return this.questionType !== "multiple_select";
      },
      validate: {
        validator: function (value) {
          if (this.questionType === "multiple_select") {
            return value === undefined || value === null;
          }
          return (
            Number.isInteger(value) &&
            value >= 0 &&
            value < this.options.length
          );
        },
        message: "Correct option index is invalid.",
      },
    },

    correctOptionIndices: {
      type: [Number],
      default: undefined,
      validate: {
        validator: function (value) {
          if (this.questionType !== "multiple_select") {
            return value === undefined || value.length === 0;
          }
          return (
            Array.isArray(value) &&
            value.length >= 2 &&
            new Set(value).size === value.length &&
            value.every(
              (index) =>
                Number.isInteger(index) &&
                index >= 0 &&
                index < this.options.length
            )
          );
        },
        message:
          "Multiple-select questions must have at least two unique correct option indices within the options list.",
      },
    },

    marks: {
      type: Number,
      required: [true, "Question marks are required"],
      min: [1, "Marks must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Marks must be a positive integer.",
      },
    },

    explanation: {
      type: String,
      trim: true,
      maxlength: [1000, "Explanation cannot exceed 1000 characters"],
      default: "",
    },

    order: {
      type: Number,
      required: [true, "Question order is required"],
      min: [1, "Question order must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Question order must be an integer.",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Ensure question order is unique within a quiz
questionSchema.index(
  { quiz: 1, order: 1 },
  { unique: true }
);

const Question = mongoose.model("Question", questionSchema);

export default Question;


import mongoose from "mongoose";

const optionSnapshotSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
  },
  { _id: false }
);

const quizSnapshotSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    duration: Number,
    totalMarks: Number,
    passingMarks: Number,
    showResultImmediately: Boolean,
    negativeMarking: Boolean,
    negativeMarksPerWrongAnswer: Number,
    rewardXP: Number,
    rewardPoints: Number,
    passBonusXP: Number,
    passBonusPoints: Number,
    highScoreThreshold: Number,
    highScoreBonusXP: Number,
    highScoreBonusPoints: Number,
  },
  { _id: false }
);

const questionSnapshotSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    questionText: { type: String, required: true },
    questionType: {
      type: String,
      enum: ["mcq", "multiple_select", "true_false"],
      required: true,
    },
    options: { type: [optionSnapshotSchema], required: true },
    correctOptionIndex: Number,
    correctOptionIndices: [Number],
    marks: { type: Number, required: true },
    explanation: { type: String, default: "" },
    topic: { type: String, default: "General" },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const resultDetailSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    questionText: { type: String, required: true },
    questionType: {
      type: String,
      enum: ["mcq", "multiple_select", "true_false"],
      required: true,
    },
    options: { type: [optionSnapshotSchema], required: true },
    selectedOptionIndex: Number,
    selectedOptionIndices: [Number],
    correctOptionIndex: Number,
    correctOptionIndices: [Number],
    marks: { type: Number, required: true },
    marksAwarded: { type: Number, required: true },
    explanation: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false },
    isAnswered: { type: Boolean, default: false },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: [true, "Quiz reference is required"],
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
    },

    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      default: null,
    },

    attemptNumber: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },

    quizSnapshot: {
      type: quizSnapshotSchema,
      default: undefined,
    },

    questionSnapshot: {
      type: [questionSnapshotSchema],
      default: [],
    },

    resultDetails: {
      type: [resultDetailSchema],
      default: [],
    },

    correctAnswers: {
      type: Number,
      default: 0,
      min: 0,
    },

    wrongAnswers: {
      type: Number,
      default: 0,
      min: 0,
    },

    unanswered: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: {
        values: [
          "in_progress",
          "submitted",
          "evaluated",
          "expired",
        ],
        message: "Invalid quiz attempt status",
      },
      default: "in_progress",
      required: true,
    },

    // Stores the original question sequence for this attempt.
    questionOrder: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Question",
      },
    ],

    answers: [
      {
        question: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },

        selectedOptionIndex: {
          type: Number,
          min: [0, "Selected option index cannot be negative"],
          validate: {
            validator: Number.isInteger,
            message: "Selected option index must be an integer",
          },
        },

        selectedOptionIndices: {
          type: [Number],
          default: undefined,
          validate: {
            validator: (indices) =>
              Array.isArray(indices) &&
              indices.length > 0 &&
              indices.length <= 4 &&
              new Set(indices).size === indices.length &&
              indices.every(
                (index) => Number.isInteger(index) && index >= 0
              ),
            message: "Selected option indices are invalid.",
          },
        },
      },
    ],

    obtainedMarks: {
      type: Number,
      default: 0,
      min: [0, "Obtained marks cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Obtained marks must be a valid number",
      },
    },

    totalMarks: {
      type: Number,
      required: true,
      min: [1, "Total marks must be at least 1"],
      validate: {
        validator: Number.isFinite,
        message: "Total marks must be a valid number",
      },
    },

    percentage: {
      type: Number,
      default: 0,
      min: [0, "Percentage cannot be negative"],
      max: [100, "Percentage cannot exceed 100"],
      validate: {
        validator: Number.isFinite,
        message: "Percentage must be a valid number",
      },
    },

    isPassed: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Validate attempt timestamps and evaluation state
quizAttemptSchema.pre("validate", function () {
  if (
    this.submittedAt &&
    this.submittedAt < this.startedAt
  ) {
    this.invalidate(
      "submittedAt",
      "Submission time cannot be earlier than start time."
    );
  }

  if (
    this.status === "in_progress" &&
    this.submittedAt
  ) {
    this.invalidate(
      "submittedAt",
      "An in-progress attempt cannot have a submission timestamp."
    );
  }

  if (
    ["submitted", "evaluated"].includes(this.status) &&
    !this.submittedAt
  ) {
    this.invalidate(
      "submittedAt",
      "Submitted attempts must have a submission timestamp."
    );
  }

  if (
    this.status === "evaluated" &&
    this.totalMarks > 0 &&
    this.obtainedMarks > this.totalMarks
  ) {
    this.invalidate(
      "obtainedMarks",
      "Obtained marks cannot exceed total marks."
    );
  }
});

// General student quiz attempt lookup
quizAttemptSchema.index({
  student: 1,
  quiz: 1,
  createdAt: -1,
});

// Instructor analytics query attempts by owned quiz and evaluation status.
quizAttemptSchema.index({
  quiz: 1,
  status: 1,
  submittedAt: -1,
});

// Only one active attempt per student per quiz
quizAttemptSchema.index(
  {
    student: 1,
    quiz: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "in_progress",
    },
  }
);

const QuizAttempt = mongoose.model(
  "QuizAttempt",
  quizAttemptSchema
);

export default QuizAttempt;

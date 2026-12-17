
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },

    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
      maxlength: 2000,
    },

    questionType: {
      type: String,
      enum: ["mcq", "true_false"],
      default: "mcq",
      required: true,
    },

    options: [
      {
        text: {
          type: String,
          required: true,
          trim: true,
        },
      },
    ],

    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
    },

    marks: {
      type: Number,
      required: true,
      min: 1,
    },

    explanation: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    order: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

questionSchema.index({ quiz: 1, order: 1 }, { unique: true });

const Question = mongoose.model("Question", questionSchema);

export default Question;

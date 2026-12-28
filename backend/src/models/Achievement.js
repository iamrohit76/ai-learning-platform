
import mongoose from "mongoose";

const achievementSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    icon: {
      type: String,
      default: "trophy",
      trim: true,
    },

    category: {
      type: String,
      enum: [
        "learning",
        "quiz",
        "streak",
        "course",
        "milestone",
      ],
      required: true,
    },

    requirement: {
      type: {
        type: String,
        enum: [
          "lessons_completed",
          "quizzes_completed",
          "quizzes_passed",
          "streak_days",
          "courses_completed",
          "total_xp",
        ],
        required: true,
      },

      value: {
        type: Number,
        required: true,
        min: 1,
      },
    },

    xpReward: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsReward: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

achievementSchema.index({
  category: 1,
  isActive: 1,
});

achievementSchema.index(
  { name: 1 },
  { unique: true }
);

const Achievement = mongoose.model(
  "Achievement",
  achievementSchema
);

export default Achievement;

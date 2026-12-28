
import mongoose from "mongoose";

const studentAchievementSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    achievement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Achievement",
      required: true,
    },

    unlockedAt: {
      type: Date,
      default: Date.now,
    },

    xpAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// A student can unlock each achievement only once.
studentAchievementSchema.index(
  {
    student: 1,
    achievement: 1,
  },
  {
    unique: true,
  }
);

// Retrieve a student's achievements.
studentAchievementSchema.index({
  student: 1,
  unlockedAt: -1,
});

const StudentAchievement = mongoose.model(
  "StudentAchievement",
  studentAchievementSchema
);

export default StudentAchievement;

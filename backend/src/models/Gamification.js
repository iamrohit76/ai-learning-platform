
import mongoose from "mongoose";

const courseGamificationSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },

    xp: {
      type: Number,
      default: 0,
      min: 0,
    },

    points: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const gamificationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    totalXP: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    level: {
      type: Number,
      default: 1,
      min: 1,
    },

    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },

    longestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastLearningActivity: {
      type: Date,
      default: null,
    },

    courses: {
      type: [courseGamificationSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

gamificationSchema.index({ totalXP: -1 });
gamificationSchema.index({ totalPoints: -1 });

const Gamification = mongoose.model(
  "Gamification",
  gamificationSchema
);

export default Gamification;

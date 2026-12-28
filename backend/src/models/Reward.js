
import mongoose from "mongoose";

const rewardSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    eventKey: {
      type: String,
      required: true,
      trim: true,
    },

    sourceType: {
      type: String,
      enum: ["lesson", "quiz", "achievement", "streak", "bonus"],
      required: true,
    },

    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    xp: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    points: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate rewards for the same event.
rewardSchema.index(
  { student: 1, eventKey: 1 },
  { unique: true }
);

// Student reward history.
rewardSchema.index({
  student: 1,
  createdAt: -1,
});

// Course leaderboard calculations.
rewardSchema.index({
  course: 1,
  student: 1,
});

const Reward = mongoose.model("Reward", rewardSchema);

export default Reward;

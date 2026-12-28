
import mongoose from "mongoose";
import { z } from "zod";

// Validate MongoDB ObjectId
const objectIdSchema = z.string().refine(
  (value) => mongoose.isValidObjectId(value),
  {
    message: "Invalid MongoDB ID.",
  }
);

// Leaderboard pagination
export const leaderboardQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10),
});

// Course leaderboard parameters
export const courseLeaderboardParamsSchema = z.object({
  courseId: objectIdSchema,
});

// Reward history pagination
export const rewardHistoryQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10),
});

export default {
  leaderboardQuerySchema,
  courseLeaderboardParamsSchema,
  rewardHistoryQuerySchema,
};

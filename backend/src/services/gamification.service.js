
import mongoose from "mongoose";

import Gamification from "../models/Gamification.js";
import Reward from "../models/Reward.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

const LEVEL_XP = 500;

// COMMON HELPERS

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const calculateLevel = (totalXP) => {
  return Math.floor(totalXP / LEVEL_XP) + 1;
};

const validatePagination = (page, limit) => {
  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 50
  ) {
    throw createError("Invalid pagination values.");
  }
};

// ==========================================
// GET OR CREATE GAMIFICATION PROFILE
// ==========================================

export const getOrCreateGamification = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  return Gamification.findOneAndUpdate(
    { student: studentId },
    {
      $setOnInsert: {
        student: studentId,
        totalXP: 0,
        totalPoints: 0,
        level: 1,
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );
};

// ==========================================
// TRANSACTION-SAFE REWARD PROCESSING
// ==========================================

export const awardReward = async ({
  studentId,
  eventKey,
  sourceType,
  sourceId = null,
  courseId = null,
  xp = 0,
  points = 0,
  description,
}) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  if (!eventKey || typeof eventKey !== "string") {
    throw createError("A valid reward event key is required.");
  }

  if (!Number.isSafeInteger(xp) || xp < 0) {
    throw createError("XP must be a non-negative integer.");
  }

  if (!Number.isSafeInteger(points) || points < 0) {
    throw createError("Points must be a non-negative integer.");
  }

  if (xp === 0 && points === 0) {
    throw createError("A reward must contain XP or points.");
  }

  if (!description || typeof description !== "string") {
    throw createError("Reward description is required.");
  }

  if (courseId && !mongoose.isValidObjectId(courseId)) {
    throw createError("Invalid course ID.");
  }

  if (sourceId && !mongoose.isValidObjectId(sourceId)) {
    throw createError("Invalid source ID.");
  }

  const studentObjectId = new mongoose.Types.ObjectId(studentId);

  const session = await mongoose.startSession();

  let rewardResult;

  try {
    await session.withTransaction(async () => {
      // Check whether this event has already been rewarded.
      const existingReward = await Reward.findOne({
        student: studentObjectId,
        eventKey,
      }).session(session);

      if (existingReward) {
        rewardResult = {
          rewarded: false,
          message: "This activity has already been rewarded.",
        };
        return;
      }

      // Create reward ledger record.
      const rewards = await Reward.create(
        [
          {
            student: studentObjectId,
            eventKey,
            sourceType,
            sourceId,
            course: courseId,
            xp,
            points,
            description,
          },
        ],
        { session }
      );

      // Ensure gamification profile exists.
      let profile = await Gamification.findOne({
        student: studentObjectId,
      }).session(session);

      if (!profile) {
        const profiles = await Gamification.create(
          [
            {
              student: studentObjectId,
              totalXP: 0,
              totalPoints: 0,
              level: 1,
            },
          ],
          { session }
        );

        profile = profiles[0];
      }

      // Update global XP and points.
      profile.totalXP += xp;
      profile.totalPoints += points;
      profile.level = calculateLevel(profile.totalXP);

      // Update course-specific statistics.
      if (courseId) {
        const courseIndex = profile.courses.findIndex(
          (item) => item.course.toString() === courseId.toString()
        );

        if (courseIndex === -1) {
          profile.courses.push({
            course: courseId,
            xp,
            points,
          });
        } else {
          profile.courses[courseIndex].xp += xp;
          profile.courses[courseIndex].points += points;
        }
      }

      await profile.save({ session });

      rewardResult = {
        rewarded: true,
        reward: rewards[0],
        profile,
      };
    });

    return rewardResult;
  } catch (error) {
    if (error.code === 11000) {
      return {
        rewarded: false,
        message: "This activity has already been rewarded.",
      };
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// UPDATE DAILY LEARNING STREAK
// ==========================================

export const updateLearningStreak = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  const session = await mongoose.startSession();

  let updatedProfile;

  try {
    await session.withTransaction(async () => {
      const profile = await Gamification.findOneAndUpdate(
        { student: studentId },
        {
          $setOnInsert: {
            student: studentId,
            totalXP: 0,
            totalPoints: 0,
            level: 1,
          },
        },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
          session,
        }
      );

      const now = new Date();

      const today = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate()
        )
      );

      const yesterday = new Date(today);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);

      const lastActivity = profile.lastLearningActivity
        ? new Date(profile.lastLearningActivity)
        : null;

      if (lastActivity) {
        const lastDate = new Date(
          Date.UTC(
            lastActivity.getUTCFullYear(),
            lastActivity.getUTCMonth(),
            lastActivity.getUTCDate()
          )
        );

        if (lastDate.getTime() === today.getTime()) {
          updatedProfile = profile;
          return;
        }

        if (lastDate.getTime() === yesterday.getTime()) {
          profile.currentStreak += 1;
        } else {
          profile.currentStreak = 1;
        }
      } else {
        profile.currentStreak = 1;
      }

      profile.longestStreak = Math.max(
        profile.longestStreak,
        profile.currentStreak
      );

      profile.lastLearningActivity = now;

      await profile.save({ session });

      updatedProfile = profile;
    });

    return updatedProfile;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// GET STUDENT REWARD HISTORY
// ==========================================

export const getRewardHistory = async ({
  studentId,
  page = 1,
  limit = 10,
}) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  validatePagination(page, limit);

  const skip = (page - 1) * limit;

  const [rewards, total] = await Promise.all([
    Reward.find({ student: studentId })
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Reward.countDocuments({ student: studentId }),
  ]);

  return {
    rewards,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ==========================================
// GET GAMIFICATION PROFILE
// ==========================================

export const getGamificationProfile = async (studentId) => {
  return getOrCreateGamification(studentId);
};

// ==========================================
// GLOBAL LEADERBOARD
// ==========================================

export const getGlobalLeaderboard = async ({
  page = 1,
  limit = 10,
}) => {
  validatePagination(page, limit);

  const skip = (page - 1) * limit;

  const result = await Reward.aggregate([
    {
      $group: {
        _id: "$student",
        totalXP: { $sum: "$xp" },
        totalPoints: { $sum: "$points" },
      },
    },
    {
      $lookup: {
        from: User.collection.name,
        localField: "_id",
        foreignField: "_id",
        as: "studentInfo",
      },
    },
    {
      $unwind: "$studentInfo",
    },
    {
      $match: {
        "studentInfo.role": "student",
      },
    },
    {
      $sort: {
        totalXP: -1,
        totalPoints: -1,
        _id: 1,
      },
    },
    {
      $facet: {
        leaderboard: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              studentId: "$_id",
              name: "$studentInfo.name",
              totalXP: 1,
              totalPoints: 1,
            },
          },
        ],
        totalCount: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const leaderboardData = result[0]?.leaderboard || [];
  const total = result[0]?.totalCount[0]?.total || 0;

  const leaderboard = leaderboardData.map((item, index) => ({
    rank: skip + index + 1,
    studentId: item.studentId,
    name: item.name,
    totalXP: item.totalXP,
    totalPoints: item.totalPoints,
    level: calculateLevel(item.totalXP),
  }));

  return {
    leaderboard,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ==========================================
// COURSE-WISE LEADERBOARD
// ==========================================

export const getCourseLeaderboard = async ({
  courseId,
  studentId,
  page = 1,
  limit = 10,
}) => {
  if (!mongoose.isValidObjectId(courseId)) {
    throw createError("Invalid course ID.");
  }

  validatePagination(page, limit);

  const course = await Course.findOne({
    _id: courseId,
    status: "published",
  }).select("_id");
  if (!course) {
    throw createError("Published course not found.", 404);
  }

  const enrollment = await Enrollment.exists({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] },
  });
  if (!enrollment) {
    throw createError("You are not enrolled in this course.", 403);
  }

  const skip = (page - 1) * limit;
  const courseObjectId = new mongoose.Types.ObjectId(courseId);

  const result = await Reward.aggregate([
    {
      $match: {
        course: courseObjectId,
      },
    },
    {
      $group: {
        _id: "$student",
        totalXP: { $sum: "$xp" },
        totalPoints: { $sum: "$points" },
      },
    },
    {
      $lookup: {
        from: User.collection.name,
        localField: "_id",
        foreignField: "_id",
        as: "studentInfo",
      },
    },
    {
      $unwind: "$studentInfo",
    },
    {
      $match: {
        "studentInfo.role": "student",
      },
    },
    {
      $sort: {
        totalXP: -1,
        totalPoints: -1,
        _id: 1,
      },
    },
    {
      $facet: {
        leaderboard: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              studentId: "$_id",
              name: "$studentInfo.name",
              totalXP: 1,
              totalPoints: 1,
            },
          },
        ],
        totalCount: [
          { $count: "total" },
        ],
      },
    },
  ]);

  const leaderboardData = result[0]?.leaderboard || [];
  const total = result[0]?.totalCount[0]?.total || 0;

  const leaderboard = leaderboardData.map((item, index) => ({
    rank: skip + index + 1,
    studentId: item.studentId,
    name: item.name,
    totalXP: item.totalXP,
    totalPoints: item.totalPoints,
    level: calculateLevel(item.totalXP),
  }));

  return {
    courseId: courseObjectId,
    leaderboard,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

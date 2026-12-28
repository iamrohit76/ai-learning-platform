
import mongoose from "mongoose";

import Achievement from "../models/Achievement.js";
import StudentAchievement from "../models/StudentAchievement.js";
import Progress from "../models/Progress.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Enrollment from "../models/Enrollment.js";
import Gamification from "../models/Gamification.js";
import Reward from "../models/Reward.js";

import { awardReward } from "./gamification.service.js";
import { createNotification } from "./notification.service.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ==========================================
// GET STUDENT ACHIEVEMENT STATISTICS
// ==========================================

const getStudentStatistics = async (studentId) => {
  const [
    lessonsCompleted,
    quizzesCompleted,
    quizzesPassed,
    coursesCompleted,
    profile,
    xpResult,
  ] = await Promise.all([
    Progress.countDocuments({
      student: studentId,
      isCompleted: true,
    }),

    QuizAttempt.countDocuments({
      student: studentId,
      status: { $in: ["submitted", "evaluated", "expired"] },
    }),

    QuizAttempt.countDocuments({
      student: studentId,
      isPassed: true,
    }),

    Enrollment.countDocuments({
      student: studentId,
      status: "completed",
    }),

    Gamification.findOne({ student: studentId }).lean(),

    Reward.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
        },
      },
      {
        $group: {
          _id: null,
          totalXP: { $sum: "$xp" },
        },
      },
    ]),
  ]);

  return {
    lessons_completed: lessonsCompleted,
    quizzes_completed: quizzesCompleted,
    quizzes_passed: quizzesPassed,
    streak_days: profile?.currentStreak || 0,
    courses_completed: coursesCompleted,
    total_xp: xpResult[0]?.totalXP || 0,
  };
};

// ==========================================
// SEND ACHIEVEMENT NOTIFICATION
// ==========================================

const sendAchievementNotification = async ({
  studentId,
  achievement,
  xp,
  points,
}) => {
  try {
    const rewardMessage =
      xp > 0 || points > 0
        ? ` You earned ${xp} XP and ${points} points.`
        : "";

    await createNotification({
      recipient: studentId,
      title: "Achievement Unlocked!",
      message: `Congratulations! You unlocked "${achievement.name}".${rewardMessage}`,
      type: "gamification",
    });
  } catch (error) {
    // Achievement remains unlocked even if notification delivery fails.
    console.error(
      "Achievement notification failed:",
      error.message
    );
  }
};

// ==========================================
// CHECK AND UNLOCK ACHIEVEMENTS
// ==========================================

export const checkAndUnlockAchievements = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  const studentObjectId = new mongoose.Types.ObjectId(studentId);

  const [
    achievements,
    statistics,
    existingAchievements,
  ] = await Promise.all([
    Achievement.find({ isActive: true }).lean(),

    getStudentStatistics(studentObjectId),

    StudentAchievement.find({
      student: studentObjectId,
    })
      .select("achievement")
      .lean(),
  ]);

  const unlockedIds = new Set(
    existingAchievements.map((item) =>
      item.achievement.toString()
    )
  );

  const newlyUnlocked = [];

  for (const achievement of achievements) {
    const achievementId = achievement._id.toString();

    if (unlockedIds.has(achievementId)) {
      continue;
    }

    const requirementType = achievement.requirement.type;
    const requiredValue = achievement.requirement.value;

    const currentValue = statistics[requirementType] ?? 0;

    if (currentValue < requiredValue) {
      continue;
    }

    const xp = achievement.xpReward || 0;
    const points = achievement.pointsReward || 0;

    // Award the achievement reward using a unique event key.
    if (xp > 0 || points > 0) {
      await awardReward({
        studentId: studentObjectId,
        eventKey: `achievement:${achievementId}`,
        sourceType: "achievement",
        sourceId: achievement._id,
        xp,
        points,
        description: `Achievement unlocked: ${achievement.name}`,
      });
    }

    // Create the achievement record only once.
    let studentAchievement;

    try {
      studentAchievement = await StudentAchievement.create({
        student: studentObjectId,
        achievement: achievement._id,
        unlockedAt: new Date(),
        xpAwarded: xp,
        pointsAwarded: points,
      });
    } catch (error) {
      if (error.code === 11000) {
        unlockedIds.add(achievementId);
        continue;
      }

      throw error;
    }

    // Send notification only after a new achievement record is created.
    await sendAchievementNotification({
      studentId: studentObjectId,
      achievement,
      xp,
      points,
    });

    newlyUnlocked.push({
      achievement: achievement.name,
      description: achievement.description,
      icon: achievement.icon,
      category: achievement.category,
      xpAwarded: studentAchievement.xpAwarded,
      pointsAwarded: studentAchievement.pointsAwarded,
      unlockedAt: studentAchievement.unlockedAt,
    });

    unlockedIds.add(achievementId);
  }

  return {
    statistics,
    newlyUnlocked,
    totalNewAchievements: newlyUnlocked.length,
  };
};

// ==========================================
// GET STUDENT UNLOCKED ACHIEVEMENTS
// ==========================================

export const getStudentAchievements = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  const achievements = await StudentAchievement.find({
    student: studentId,
  })
    .populate(
      "achievement",
      "name description icon category requirement"
    )
    .sort({ unlockedAt: -1 })
    .lean();

  return achievements;
};

export const getStudentAchievementCatalog = async (studentId) => {
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.");
  }

  const studentObjectId = new mongoose.Types.ObjectId(studentId);
  const [achievements, statistics, unlockedAchievements] = await Promise.all([
    Achievement.find({ isActive: true }).lean(),
    getStudentStatistics(studentObjectId),
    StudentAchievement.find({ student: studentObjectId }).lean(),
  ]);
  const unlockedById = new Map(
    unlockedAchievements.map((item) => [item.achievement.toString(), item])
  );

  return achievements.map((achievement) => {
    const unlocked = unlockedById.get(achievement._id.toString());
    const requirementType = achievement.requirement.type;
    return {
      ...achievement,
      currentValue: statistics[requirementType] ?? 0,
      isUnlocked: Boolean(unlocked),
      unlockedAt: unlocked?.unlockedAt ?? null,
    };
  });
};

export default {
  checkAndUnlockAchievements,
  getStudentAchievements,
};

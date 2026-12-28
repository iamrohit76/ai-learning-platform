
import {
  checkAndUnlockAchievements,
  getStudentAchievements,
  getStudentAchievementCatalog,
} from "../services/achievement.service.js";

// ==========================================
// CHECK AND UNLOCK STUDENT ACHIEVEMENTS
// ==========================================

export const checkAchievementsController = async (
  req,
  res,
  next
) => {
  try {
    const result = await checkAndUnlockAchievements(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Achievement check completed successfully.",
      data: {
        statistics: result.statistics,
        newlyUnlocked: result.newlyUnlocked,
        totalNewAchievements: result.totalNewAchievements,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET STUDENT ACHIEVEMENTS
// ==========================================

export const getStudentAchievementsController = async (
  req,
  res,
  next
) => {
  try {
    const achievements = await getStudentAchievements(
      req.user.id
    );

    return res.status(200).json({
      success: true,
      message: "Student achievements retrieved successfully.",
      data: {
        achievements,
        totalAchievements: achievements.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudentAchievementCatalogController = async (req, res, next) => {
  try {
    const achievements = await getStudentAchievementCatalog(req.user.id);
    return res.status(200).json({
      success: true,
      message: "Achievement catalog retrieved successfully.",
      data: { achievements, totalAchievements: achievements.length },
    });
  } catch (error) {
    next(error);
  }
};

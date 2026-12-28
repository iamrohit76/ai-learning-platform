
import {
  getGamificationProfile,
  getRewardHistory,
  getGlobalLeaderboard,
  getCourseLeaderboard,
} from "../services/gamification.service.js";

// COMMON PAGINATION HELPER
const getPagination = (query) => {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 50
  ) {
    const error = new Error(
      "Invalid pagination values. Page must be at least 1 and limit must be between 1 and 50."
    );

    error.statusCode = 400;
    throw error;
  }

  return { page, limit };
};

// GET STUDENT GAMIFICATION PROFILE
export const getGamificationProfileController = async (
  req,
  res,
  next
) => {
  try {
    const profile = await getGamificationProfile(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Gamification profile retrieved successfully.",
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

// GET STUDENT REWARD HISTORY
export const getRewardHistoryController = async (
  req,
  res,
  next
) => {
  try {
    const { page, limit } = getPagination(req.query);

    const result = await getRewardHistory({
      studentId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Reward history retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET GLOBAL LEADERBOARD
export const getGlobalLeaderboardController = async (
  req,
  res,
  next
) => {
  try {
    const { page, limit } = getPagination(req.query);

    const result = await getGlobalLeaderboard({
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Global leaderboard retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// GET COURSE-WISE LEADERBOARD
export const getCourseLeaderboardController = async (
  req,
  res,
  next
) => {
  try {
    const { courseId } = req.params;

    const { page, limit } = getPagination(req.query);

    const result = await getCourseLeaderboard({
      courseId,
      studentId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Course leaderboard retrieved successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

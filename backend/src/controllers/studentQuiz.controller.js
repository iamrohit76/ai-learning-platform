
import { getPublishedQuizzes } from "../services/studentQuiz.service.js";

// GET PUBLISHED QUIZZES

export const getPublishedQuizzesController = async (
  req,
  res,
  next
) => {
  try {
    const page = Number.parseInt(req.query.page, 10) || 1;
    const limit = Number.parseInt(req.query.limit, 10) || 10;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be positive and limit must be between 1 and 50.",
      });
    }

    const result = await getPublishedQuizzes({
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Published quizzes fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

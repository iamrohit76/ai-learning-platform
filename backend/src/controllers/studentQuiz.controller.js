
import mongoose from "mongoose";

import {
  getPublishedQuizzes,
  startQuizAttempt,
  submitQuizAttempt,
  getQuizAttemptResult,
} from "../services/studentQuiz.service.js";

import {
  submitQuizAttemptSchema,
} from "../validators/studentQuiz.validator.js";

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

// START QUIZ ATTEMPT

export const startQuizAttemptController = async (
  req,
  res,
  next
) => {
  try {
    const { quizId } = req.params;

    if (!mongoose.isValidObjectId(quizId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const result = await startQuizAttempt({
      quizId,
      studentId: req.user.id,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message:
          "Quiz not found, not published, or unavailable at this time.",
      });
    }

    return res.status(200).json({
      success: true,
      message: result.isExistingAttempt
        ? "Your existing quiz attempt has been retrieved."
        : "Quiz attempt started successfully.",
      data: {
        attempt: {
          id: result.attempt._id,
          status: result.attempt.status,
          startedAt: result.attempt.startedAt,
          expiresAt: result.expiresAt,
        },
        quiz: result.quiz,
        questions: result.questions,
        isExistingAttempt: result.isExistingAttempt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// SUBMIT QUIZ ATTEMPT

export const submitQuizAttemptController = async (
  req,
  res,
  next
) => {
  try {
    const { attemptId } = req.params;

    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz attempt ID.",
      });
    }

    const validation = submitQuizAttemptSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Answer validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await submitQuizAttempt({
      attemptId,
      studentId: req.user.id,
      answers: validation.data.answers,
    });

    return res.status(200).json({
      success: true,
      message: "Quiz submitted and evaluated successfully",
      data: {
        result,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET QUIZ ATTEMPT RESULT

export const getQuizAttemptResultController = async (
  req,
  res,
  next
) => {
  try {
    const { attemptId } = req.params;

    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz attempt ID.",
      });
    }

    const result = await getQuizAttemptResult({
      attemptId,
      studentId: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Quiz result fetched successfully",
      data: {
        result,
      },
    });
  } catch (error) {
    return next(error);
  }
};

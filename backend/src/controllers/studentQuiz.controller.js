
import mongoose from "mongoose";

import {
  getPublishedQuizzes,
  startQuizAttempt,
  resumeQuizAttempt,
  submitQuizAttempt,
  getQuizAttemptResult,
  saveQuizAnswer,
  getStudentQuizHistory,
} from "../services/studentQuiz.service.js";

import {
  saveQuizAnswerSchema,
  submitQuizAttemptSchema,
} from "../validators/studentQuiz.validator.js";

// GET PUBLISHED QUIZZES
export const getPublishedQuizzesController = async (
  req,
  res,
  next
) => {
  try {
    // Strict pagination validation
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Page must be a positive integer and limit must be between 1 and 50.",
      });
    }

    const { quizId } = req.query;
    if (quizId !== undefined && (typeof quizId !== "string" || !/^[a-f\d]{24}$/i.test(quizId))) {
      return res.status(400).json({ success: false, message: "Invalid quiz ID." });
    }
    const result = await getPublishedQuizzes({
      quizId,
      studentId: req.user.id,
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

// RESUME AN EXISTING ATTEMPT AFTER NAVIGATION OR REFRESH
export const resumeQuizAttemptController = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz attempt ID.",
      });
    }

    const result = await resumeQuizAttempt({
      attemptId,
      studentId: req.user.id,
    });
    return res.status(200).json({
      success: true,
      message: "Quiz attempt resumed successfully.",
      data: {
        attempt: {
          id: result.attempt._id,
          status: result.attempt.status,
          startedAt: result.attempt.startedAt,
          expiresAt: result.expiresAt,
        },
        quiz: result.quiz,
        questions: result.questions,
        answers: result.answers,
        isExistingAttempt: true,
      },
    });
  } catch (error) {
    if (error.statusCode === 409 && error.attemptId) {
      return res.status(409).json({
        success: false,
        message: error.message,
        data: { attemptId: error.attemptId },
      });
    }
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
        answers: result.answers || [],
        isExistingAttempt: result.isExistingAttempt,
      },
    });
  } catch (error) {
    if (error.statusCode === 409 && error.attemptId) {
      return res.status(409).json({ success: false, message: error.message, data: { attemptId: error.attemptId } });
    }
    return next(error);
  }
};

// SAVE OR UPDATE AN ANSWER DURING AN ACTIVE ATTEMPT
export const saveQuizAnswerController = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({ success: false, message: "Invalid quiz attempt ID." });
    }
    const validation = saveQuizAnswerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ success: false, message: "Answer validation failed.", errors: validation.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })) });
    }
    const answer = await saveQuizAnswer({ attemptId, studentId: req.user.id, ...validation.data });
    return res.status(200).json({ success: true, message: "Answer saved successfully.", data: { answer } });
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
        result: result.resultAvailable
          ? result
          : {
              attemptId: result.attemptId,
              status: result.status,
              submittedAt: result.submittedAt,
              resultAvailable: false,
            },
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

export const getStudentQuizHistoryController = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const result = await getStudentQuizHistory({
      studentId: req.user.id,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Quiz attempt history fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

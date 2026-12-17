
import mongoose from "mongoose";

import {
  createQuiz,
  getQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  updateQuizStatus,
  addApprovedAIQuestions,
} from "../services/quiz.service.js";

import {
  createQuizSchema,
  updateQuizSchema,
  updateQuizStatusSchema,
  addApprovedAIQuestionsSchema,
} from "../validators/quiz.validator.js";

// CREATE QUIZ

export const createQuizController = async (req, res, next) => {
  try {
    const validation = createQuizSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Quiz validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const { quiz, totalQuestions } = await createQuiz(
      validation.data,
      req.user.id
    );

    return res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      data: {
        quiz: {
          id: quiz._id,
          title: quiz.title,
          description: quiz.description,
          course: quiz.course,
          instructor: quiz.instructor,
          duration: quiz.duration,
          totalMarks: quiz.totalMarks,
          passingMarks: quiz.passingMarks,
          status: quiz.status,
          totalQuestions,
          createdAt: quiz.createdAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// GET ALL QUIZZES

export const getQuizzesController = async (req, res, next) => {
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
        message: "Page must be positive and limit must be between 1 and 50.",
      });
    }

    const result = await getQuizzes({
      userId: req.user.id,
      role: req.user.role,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Quizzes fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

// GET SINGLE QUIZ

export const getQuizByIdController = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const quiz = await getQuizById({
      quizId: id,
      userId: req.user.id,
      role: req.user.role,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz details fetched successfully",
      data: { quiz },
    });
  } catch (error) {
    return next(error);
  }
};

// UPDATE QUIZ

export const updateQuizController = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const validation = updateQuizSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Quiz update validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await updateQuiz({
      quizId: id,
      userId: req.user.id,
      role: req.user.role,
      updateData: validation.data,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or you are not allowed to update it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz updated successfully",
      data: {
        quiz: {
          id: result.quiz._id,
          title: result.quiz.title,
          description: result.quiz.description,
          course: result.quiz.course,
          instructor: result.quiz.instructor,
          duration: result.quiz.duration,
          totalMarks: result.quiz.totalMarks,
          passingMarks: result.quiz.passingMarks,
          status: result.quiz.status,
          totalQuestions: result.totalQuestions,
          updatedAt: result.quiz.updatedAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE QUIZ

export const deleteQuizController = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const deletedQuiz = await deleteQuiz({
      quizId: id,
      userId: req.user.id,
      role: req.user.role,
    });

    if (!deletedQuiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or you are not allowed to delete it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Quiz deleted successfully",
      data: {
        quiz: deletedQuiz,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// UPDATE QUIZ STATUS

export const updateQuizStatusController = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const validation = updateQuizStatusSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Quiz status validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const updatedQuiz = await updateQuizStatus({
      quizId: id,
      userId: req.user.id,
      role: req.user.role,
      status: validation.data.status,
    });

    if (!updatedQuiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or you are not allowed to update it.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Quiz ${updatedQuiz.status} successfully`,
      data: {
        quiz: updatedQuiz,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ADD APPROVED AI QUESTIONS TO EXISTING QUIZ

export const addApprovedAIQuestionsController = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    const validation = addApprovedAIQuestionsSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "AI questions validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const result = await addApprovedAIQuestions({
      quizId: id,
      userId: req.user.id,
      role: req.user.role,
      questions: validation.data.questions,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found or you are not allowed to update it.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Approved AI questions added successfully",
      data: {
        quiz: {
          id: result.quiz._id,
          title: result.quiz.title,
          totalMarks: result.quiz.totalMarks,
          totalQuestions: result.totalQuestions,
          addedQuestions: result.addedQuestions,
          additionalMarks: result.additionalMarks,
          updatedAt: result.quiz.updatedAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

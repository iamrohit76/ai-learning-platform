
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Enrollment from "../models/Enrollment.js";
import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";

// COMMON HELPERS

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateManagementRole = (role) => {
  if (!["admin", "instructor"].includes(role)) {
    throw createError(
      "You are not authorized to manage quizzes.",
      403
    );
  }
};

const getQuizFilter = (quizId, userId, role) => {
  validateManagementRole(role);

  const filter = { _id: quizId };

  if (role === "instructor") {
    filter.instructor = userId;
  }

  return filter;
};

// CREATE QUIZ

export const createQuiz = async (quizData, instructorId) => {
  const session = await mongoose.startSession();

  try {
    let createdQuiz;

    await session.withTransaction(async () => {
      const totalMarks = quizData.questions.reduce(
        (total, question) => total + question.marks,
        0
      );

      const [quiz] = await Quiz.create(
        [
          {
            title: quizData.title,
            description: quizData.description,
            instructions: quizData.instructions,
            maxAttempts: quizData.maxAttempts,
            course: quizData.course || null,
            instructor: instructorId,
            duration: quizData.duration,
            totalMarks,
            passingMarks: quizData.passingMarks,
            startDate: quizData.startDate || null,
            endDate: quizData.endDate || null,
            status: "draft",
            shuffleQuestions: quizData.shuffleQuestions,
            showResultImmediately: quizData.showResultImmediately,
            negativeMarking: quizData.negativeMarking,
            negativeMarksPerWrongAnswer:
              quizData.negativeMarksPerWrongAnswer,
            rewardXP: quizData.rewardXP,
            rewardPoints: quizData.rewardPoints,
            passBonusXP: quizData.passBonusXP,
            passBonusPoints: quizData.passBonusPoints,
            highScoreThreshold: quizData.highScoreThreshold,
            highScoreBonusXP: quizData.highScoreBonusXP,
            highScoreBonusPoints: quizData.highScoreBonusPoints,
          },
        ],
        { session }
      );

      const questionDocuments = quizData.questions.map(
        (question) => ({
          quiz: quiz._id,
          questionText: question.questionText,
          topic: question.topic,
          questionType: question.questionType,
          options: question.options,
          correctOptionIndex: question.correctOptionIndex,
          correctOptionIndices: question.correctOptionIndices,
          marks: question.marks,
          explanation: question.explanation,
          order: question.order,
        })
      );

      await Question.insertMany(questionDocuments, { session });

      createdQuiz = quiz;
    });

    return {
      quiz: createdQuiz,
      totalQuestions: quizData.questions.length,
    };
  } finally {
    await session.endSession();
  }
};

// GET QUIZZES WITH PAGINATION

export const getQuizzes = async ({
  userId,
  role,
  page = 1,
  limit = 10,
  search,
  status,
  courseId,
}) => {
  validateManagementRole(role);

  const filter =
    role === "admin" ? {} : { instructor: userId };
  if (status) filter.status = status;
  if (courseId) filter.course = courseId;
  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = { $regex: escapedSearch, $options: "i" };
  }

  const skip = (page - 1) * limit;

  const [quizzes, totalQuizzes] = await Promise.all([
    Quiz.find(filter)
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Quiz.countDocuments(filter),
  ]);

  const quizIds = quizzes.map((quiz) => quiz._id);

  const questionCounts = await Question.aggregate([
    { $match: { quiz: { $in: quizIds } } },
    { $group: { _id: "$quiz", total: { $sum: 1 } } },
  ]);

  const countMap = new Map(
    questionCounts.map((item) => [
      item._id.toString(),
      item.total,
    ])
  );

  return {
    quizzes: quizzes.map((quiz) => ({
      ...quiz,
      totalQuestions: countMap.get(quiz._id.toString()) || 0,
    })),
    pagination: {
      currentPage: page,
      limit,
      totalQuizzes,
      totalPages: Math.ceil(totalQuizzes / limit),
    },
  };
};

// GET SINGLE QUIZ WITH QUESTIONS

export const getQuizById = async ({
  quizId,
  userId,
  role,
}) => {
  const filter = getQuizFilter(quizId, userId, role);

  const quiz = await Quiz.findOne(filter).lean();

  if (!quiz) {
    return null;
  }

  const questions = await Question.find({
    quiz: quiz._id,
  })
    .sort({ order: 1 })
    .lean();

  return {
    ...quiz,
    questions,
    totalQuestions: questions.length,
  };
};

// UPDATE QUIZ

export const updateQuiz = async ({
  quizId,
  userId,
  role,
  updateData,
}) => {
  const session = await mongoose.startSession();

  try {
    let updatedResult = null;

    await session.withTransaction(async () => {
      const filter = getQuizFilter(quizId, userId, role);

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      // Published quizzes are locked to protect existing attempts.
      if (quiz.status === "published") {
        throw createError(
          "Published quizzes cannot be edited. Archive the quiz and create a new version.",
          409
        );
      }

      const totalMarks = updateData.questions
        ? updateData.questions.reduce(
            (total, question) => total + question.marks,
            0
          )
        : quiz.totalMarks;

      const passingMarks =
        updateData.passingMarks !== undefined
          ? updateData.passingMarks
          : quiz.passingMarks;

      const negativeMarking =
        updateData.negativeMarking !== undefined
          ? updateData.negativeMarking
          : quiz.negativeMarking;

      const negativeMarksPerWrongAnswer =
        updateData.negativeMarksPerWrongAnswer !== undefined
          ? updateData.negativeMarksPerWrongAnswer
          : quiz.negativeMarksPerWrongAnswer;

      const startDate =
        updateData.startDate !== undefined
          ? updateData.startDate
          : quiz.startDate;

      const endDate =
        updateData.endDate !== undefined
          ? updateData.endDate
          : quiz.endDate;

      if (passingMarks > totalMarks) {
        throw createError(
          "Passing marks cannot exceed total marks.",
          400
        );
      }

      if (
        negativeMarking &&
        negativeMarksPerWrongAnswer <= 0
      ) {
        throw createError(
          "Negative marks must be greater than 0 when negative marking is enabled.",
          400
        );
      }

      if (startDate && endDate && endDate <= startDate) {
        throw createError(
          "End date must be after start date.",
          400
        );
      }

      const fieldsToUpdate = [
        "title",
        "description",
        "instructions",
        "maxAttempts",
        "course",
        "duration",
        "passingMarks",
        "startDate",
        "endDate",
        "shuffleQuestions",
        "showResultImmediately",
        "negativeMarking",
        "negativeMarksPerWrongAnswer",
        "rewardXP",
        "rewardPoints",
        "passBonusXP",
        "passBonusPoints",
        "highScoreThreshold",
        "highScoreBonusXP",
        "highScoreBonusPoints",
      ];

      fieldsToUpdate.forEach((field) => {
        if (updateData[field] !== undefined) {
          quiz[field] = updateData[field];
        }
      });

      quiz.totalMarks = totalMarks;

      await quiz.save({ session });

      let totalQuestions;

      if (updateData.questions !== undefined) {
        await Question.deleteMany(
          { quiz: quiz._id },
          { session }
        );

        const questionDocuments = updateData.questions.map(
          (question) => ({
            quiz: quiz._id,
            questionText: question.questionText,
            topic: question.topic,
            questionType: question.questionType,
            options: question.options,
            correctOptionIndex: question.correctOptionIndex,
            correctOptionIndices: question.correctOptionIndices,
            marks: question.marks,
            explanation: question.explanation,
            order: question.order,
          })
        );

        await Question.insertMany(questionDocuments, { session });

        totalQuestions = questionDocuments.length;
      } else {
        totalQuestions = await Question.countDocuments({
          quiz: quiz._id,
        }).session(session);
      }

      updatedResult = {
        quiz,
        totalQuestions,
      };
    });

    return updatedResult;
  } finally {
    await session.endSession();
  }
};

// DELETE QUIZ

export const deleteQuiz = async ({
  quizId,
  userId,
  role,
}) => {
  const session = await mongoose.startSession();

  try {
    let deletedQuiz = null;

    await session.withTransaction(async () => {
      const filter = getQuizFilter(quizId, userId, role);

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      // Preserve quiz history when attempts already exist.
      const existingAttempts = await QuizAttempt.exists({
        quiz: quiz._id,
      }).session(session);

      if (existingAttempts) {
        throw createError(
          "This quiz cannot be deleted because student attempts already exist. Archive it instead.",
          409
        );
      }

      await Question.deleteMany(
        { quiz: quiz._id },
        { session }
      );

      await quiz.deleteOne({ session });

      deletedQuiz = {
        id: quiz._id,
        title: quiz.title,
      };
    });

    return deletedQuiz;
  } finally {
    await session.endSession();
  }
};

// UPDATE QUIZ STATUS AND NOTIFY ENROLLED STUDENTS

export const updateQuizStatus = async ({
  quizId,
  userId,
  role,
  status,
}) => {
  const session = await mongoose.startSession();

  let result = null;
  let notificationData = null;

  try {
    await session.withTransaction(async () => {
      const filter = getQuizFilter(quizId, userId, role);

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      const wasAlreadyPublished = quiz.status === "published";

      if (status === "published") {
        const totalQuestions = await Question.countDocuments({
          quiz: quiz._id,
        }).session(session);

        if (totalQuestions === 0) {
          throw createError(
            "A quiz must contain at least one question before publishing.",
            400
          );
        }

        if (quiz.passingMarks > quiz.totalMarks) {
          throw createError(
            "Passing marks cannot exceed total marks.",
            400
          );
        }

        if (
          quiz.startDate &&
          quiz.endDate &&
          quiz.endDate <= quiz.startDate
        ) {
          throw createError(
            "End date must be after start date.",
            400
          );
        }
      }

      quiz.status = status;

      await quiz.save({ session });

      result = {
        id: quiz._id,
        title: quiz.title,
        status: quiz.status,
        totalMarks: quiz.totalMarks,
        passingMarks: quiz.passingMarks,
        updatedAt: quiz.updatedAt,
      };

      if (
        status === "published" &&
        !wasAlreadyPublished &&
        quiz.course
      ) {
        notificationData = {
          quizId: quiz._id,
          courseId: quiz.course,
          title: quiz.title,
        };
      }
    });

    // Create notifications after the quiz transaction commits.
    if (result && notificationData) {
      try {
        const enrollments = await Enrollment.find({
          course: notificationData.courseId,
          status: { $in: ["active", "completed"] },
        })
          .select("student")
          .lean();

        const notifications = enrollments.map((enrollment) => ({
          recipient: enrollment.student,
          sender: userId,
          title: "New Quiz Published",
          message: `A new quiz "${notificationData.title}" has been published. You can attempt it now.`,
          type: "quiz",
          relatedId: notificationData.quizId,
          relatedModel: "Quiz",
        }));

        if (notifications.length > 0) {
          const savedNotifications = await Notification.insertMany(
            notifications
          );

          for (const notification of savedNotifications) {
            emitNotificationToUser(
              notification.recipient.toString(),
              notification
            );
          }

          result.notificationsCreated = savedNotifications.length;
        } else {
          result.notificationsCreated = 0;
        }
      } catch (notificationError) {
        console.error(
          "Quiz notification creation failed:",
          notificationError.message
        );

        result.notificationsCreated = 0;
        result.notificationError =
          "Quiz published, but student notifications could not be created.";
      }
    }

    return result;
  } finally {
    await session.endSession();
  }
};

// ADD APPROVED AI-GENERATED QUESTIONS TO EXISTING QUIZ

export const addApprovedAIQuestions = async ({
  quizId,
  userId,
  role,
  questions,
}) => {
  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const filter = getQuizFilter(quizId, userId, role);

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      // Do not modify a published quiz.
      if (quiz.status === "published") {
        throw createError(
          "AI questions cannot be added to a published quiz. Archive the quiz and create a new version.",
          409
        );
      }

      const lastQuestion = await Question.findOne({
        quiz: quiz._id,
      })
        .sort({ order: -1 })
        .select("order")
        .session(session)
        .lean();

      const startingOrder = lastQuestion
        ? lastQuestion.order
        : 0;

      // Defense-in-depth validation.
      for (const question of questions) {
        if (
          question.questionType !== "mcq" ||
          !question.topic ||
          typeof question.topic !== "string" ||
          question.topic.trim().length < 2 ||
          question.topic.trim().length > 100 ||
          !Array.isArray(question.options) ||
          question.options.length !== 4 ||
          !Number.isInteger(question.correctOptionIndex) ||
          question.correctOptionIndex < 0 ||
          question.correctOptionIndex > 3 ||
          !Number.isInteger(question.marks) ||
          question.marks < 1
        ) {
          throw createError(
            "One or more AI questions contain invalid data.",
            400
          );
        }
      }

      const questionDocuments = questions.map(
        (question, index) => ({
          quiz: quiz._id,
          questionText: question.questionText,
          topic: question.topic.trim(),
          questionType: question.questionType,
          options: question.options,
          correctOptionIndex: question.correctOptionIndex,
          marks: question.marks,
          explanation: question.explanation || "",
          order: startingOrder + index + 1,
        })
      );

      const additionalMarks = questionDocuments.reduce(
        (total, question) => total + question.marks,
        0
      );

      await Question.insertMany(questionDocuments, {
        session,
      });

      quiz.totalMarks += additionalMarks;

      if (quiz.passingMarks > quiz.totalMarks) {
        throw createError(
          "Passing marks cannot exceed the updated total marks.",
          400
        );
      }

      await quiz.save({ session });

      const totalQuestions = await Question.countDocuments({
        quiz: quiz._id,
      }).session(session);

      result = {
        quiz,
        totalQuestions,
        addedQuestions: questionDocuments.length,
        additionalMarks,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

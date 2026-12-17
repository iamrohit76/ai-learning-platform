
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";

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
          },
        ],
        { session }
      );

      const questionDocuments = quizData.questions.map((question) => ({
        quiz: quiz._id,
        questionText: question.questionText,
        questionType: question.questionType,
        options: question.options,
        correctOptionIndex: question.correctOptionIndex,
        marks: question.marks,
        explanation: question.explanation,
        order: question.order,
      }));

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
}) => {
  const filter = role === "admin" ? {} : { instructor: userId };

  const skip = (page - 1) * limit;

  const [quizzes, totalQuizzes] = await Promise.all([
    Quiz.find(filter)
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
    questionCounts.map((item) => [item._id.toString(), item.total])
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
  const filter = { _id: quizId };

  if (role !== "admin") {
    filter.instructor = userId;
  }

  const quiz = await Quiz.findOne(filter).lean();

  if (!quiz) {
    return null;
  }

  const questions = await Question.find({ quiz: quiz._id })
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
      const filter = { _id: quizId };

      if (role !== "admin") {
        filter.instructor = userId;
      }

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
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
        const error = new Error(
          "Passing marks cannot exceed total marks."
        );
        error.statusCode = 400;
        throw error;
      }

      if (negativeMarking && negativeMarksPerWrongAnswer <= 0) {
        const error = new Error(
          "Negative marks must be greater than 0 when negative marking is enabled."
        );
        error.statusCode = 400;
        throw error;
      }

      if (startDate && endDate && endDate <= startDate) {
        const error = new Error("End date must be after start date.");
        error.statusCode = 400;
        throw error;
      }

      const fieldsToUpdate = [
        "title",
        "description",
        "course",
        "duration",
        "passingMarks",
        "startDate",
        "endDate",
        "shuffleQuestions",
        "showResultImmediately",
        "negativeMarking",
        "negativeMarksPerWrongAnswer",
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
            questionType: question.questionType,
            options: question.options,
            correctOptionIndex: question.correctOptionIndex,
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

export const deleteQuiz = async ({ quizId, userId, role }) => {
  const session = await mongoose.startSession();

  try {
    let deletedQuiz = null;

    await session.withTransaction(async () => {
      const filter = { _id: quizId };

      if (role !== "admin") {
        filter.instructor = userId;
      }

      const quiz = await Quiz.findOneAndDelete(filter, { session });

      if (!quiz) {
        return;
      }

      await Question.deleteMany(
        { quiz: quiz._id },
        { session }
      );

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

// UPDATE QUIZ STATUS

export const updateQuizStatus = async ({
  quizId,
  userId,
  role,
  status,
}) => {
  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const filter = { _id: quizId };

      // Instructors can manage only their own quizzes.
      // Admins can manage all quizzes.
      if (role !== "admin") {
        filter.instructor = userId;
      }

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      // Publishing requires at least one question.
      if (status === "published") {
        const totalQuestions = await Question.countDocuments({
          quiz: quiz._id,
        }).session(session);

        if (totalQuestions === 0) {
          const error = new Error(
            "A quiz must contain at least one question before publishing."
          );
          error.statusCode = 400;
          throw error;
        }

        if (quiz.passingMarks > quiz.totalMarks) {
          const error = new Error(
            "Passing marks cannot exceed total marks."
          );
          error.statusCode = 400;
          throw error;
        }

        if (
          quiz.startDate &&
          quiz.endDate &&
          quiz.endDate <= quiz.startDate
        ) {
          const error = new Error(
            "End date must be after start date."
          );
          error.statusCode = 400;
          throw error;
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
    });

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
      const filter = { _id: quizId };

      if (role !== "admin") {
        filter.instructor = userId;
      }

      const quiz = await Quiz.findOne(filter).session(session);

      if (!quiz) {
        return;
      }

      // Find the highest existing question order.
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
          !Array.isArray(question.options) ||
          question.options.length !== 4 ||
          !Number.isInteger(question.correctOptionIndex) ||
          question.correctOptionIndex < 0 ||
          question.correctOptionIndex > 3 ||
          !Number.isInteger(question.marks) ||
          question.marks < 1
        ) {
          const error = new Error(
            "One or more AI questions contain invalid data."
          );
          error.statusCode = 400;
          throw error;
        }
      }

      // Assign new sequential order numbers.
      const questionDocuments = questions.map(
        (question, index) => ({
          quiz: quiz._id,
          questionText: question.questionText,
          questionType: question.questionType,
          options: question.options,
          correctOptionIndex: question.correctOptionIndex,
          marks: question.marks,
          explanation: question.explanation || "",
          order: startingOrder + index + 1,
        })
      );

      // Calculate marks of newly approved questions.
      const additionalMarks = questionDocuments.reduce(
        (total, question) => total + question.marks,
        0
      );

      // Save approved questions.
      await Question.insertMany(questionDocuments, {
        session,
      });

      // Update existing quiz total marks.
      quiz.totalMarks += additionalMarks;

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

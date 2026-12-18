
import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";

// GET PUBLISHED QUIZZES FOR STUDENTS

export const getPublishedQuizzes = async ({
  page = 1,
  limit = 10,
}) => {
  const now = new Date();

  const filter = {
    status: "published",
    $and: [
      {
        $or: [
          { startDate: null },
          { startDate: { $exists: false } },
          { startDate: { $lte: now } },
        ],
      },
      {
        $or: [
          { endDate: null },
          { endDate: { $exists: false } },
          { endDate: { $gt: now } },
        ],
      },
    ],
  };

  const skip = (page - 1) * limit;

  const [quizzes, totalQuizzes] = await Promise.all([
    Quiz.find(filter)
      .select(
        "title description course instructor duration totalMarks passingMarks startDate endDate createdAt"
      )
      .populate("instructor", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Quiz.countDocuments(filter),
  ]);

  const quizIds = quizzes.map((quiz) => quiz._id);

  const questionCounts = await Question.aggregate([
    {
      $match: {
        quiz: { $in: quizIds },
      },
    },
    {
      $group: {
        _id: "$quiz",
        total: { $sum: 1 },
      },
    },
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

// START QUIZ ATTEMPT

export const startQuizAttempt = async ({
  quizId,
  studentId,
}) => {
  const now = new Date();

  const quiz = await Quiz.findOne({
    _id: quizId,
    status: "published",
    $and: [
      {
        $or: [
          { startDate: null },
          { startDate: { $exists: false } },
          { startDate: { $lte: now } },
        ],
      },
      {
        $or: [
          { endDate: null },
          { endDate: { $exists: false } },
          { endDate: { $gt: now } },
        ],
      },
    ],
  }).lean();

  if (!quiz) {
    return null;
  }

  const existingAttempt = await QuizAttempt.findOne({
    quiz: quizId,
    student: studentId,
    status: "in_progress",
  });

  if (existingAttempt) {
    const expiresAt = new Date(
      existingAttempt.startedAt.getTime() +
        quiz.duration * 60 * 1000
    );

    if (now >= expiresAt) {
      const error = new Error(
        "Your quiz attempt has expired."
      );
      error.statusCode = 400;
      throw error;
    }

    return {
      attempt: existingAttempt,
      quiz: {
        id: quiz._id,
        title: quiz.title,
        duration: quiz.duration,
        totalMarks: quiz.totalMarks,
      },
      questions: await getStudentQuestions(quiz._id),
      expiresAt,
      isExistingAttempt: true,
    };
  }

  const questions = await getStudentQuestions(quiz._id);

  if (questions.length === 0) {
    const error = new Error(
      "This quiz does not contain any questions."
    );
    error.statusCode = 400;
    throw error;
  }

  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    student: studentId,
    startedAt: now,
    status: "in_progress",
    totalMarks: quiz.totalMarks,
  });

  const expiresAt = new Date(
    now.getTime() + quiz.duration * 60 * 1000
  );

  return {
    attempt,
    quiz: {
      id: quiz._id,
      title: quiz.title,
      duration: quiz.duration,
      totalMarks: quiz.totalMarks,
    },
    questions,
    expiresAt,
    isExistingAttempt: false,
  };
};

// GET QUESTIONS WITHOUT CORRECT ANSWERS

const getStudentQuestions = async (quizId) => {
  return Question.find({ quiz: quizId })
    .select(
      "_id questionText questionType options marks order"
    )
    .sort({ order: 1 })
    .lean();
};

// SUBMIT AND EVALUATE QUIZ ATTEMPT

export const submitQuizAttempt = async ({
  attemptId,
  studentId,
  answers,
}) => {
  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const attempt = await QuizAttempt.findOne({
        _id: attemptId,
        student: studentId,
      }).session(session);

      if (!attempt) {
        const error = new Error("Quiz attempt not found.");
        error.statusCode = 404;
        throw error;
      }

      if (attempt.status !== "in_progress") {
        const error = new Error(
          "This quiz attempt has already been submitted."
        );
        error.statusCode = 400;
        throw error;
      }

      const quiz = await Quiz.findById(attempt.quiz).session(session);

      if (!quiz) {
        const error = new Error("Quiz not found.");
        error.statusCode = 404;
        throw error;
      }

      const now = new Date();

      const expiresAt = new Date(
        attempt.startedAt.getTime() +
          quiz.duration * 60 * 1000
      );

      if (now > expiresAt) {
        const error = new Error(
          "Quiz time has expired. Your answers cannot be submitted."
        );
        error.statusCode = 400;
        throw error;
      }

      const questions = await Question.find({
        quiz: quiz._id,
      }).session(session);

      const questionMap = new Map(
        questions.map((question) => [
          question._id.toString(),
          question,
        ])
      );

      const submittedQuestionIds = new Set();

      let obtainedMarks = 0;

      const evaluatedAnswers = answers.map((answer) => {
        const questionId = answer.questionId.toString();

        if (submittedQuestionIds.has(questionId)) {
          const error = new Error(
            "Duplicate question answers are not allowed."
          );
          error.statusCode = 400;
          throw error;
        }

        submittedQuestionIds.add(questionId);

        const question = questionMap.get(questionId);

        if (!question) {
          const error = new Error(
            "An invalid question was submitted."
          );
          error.statusCode = 400;
          throw error;
        }

        if (
          !Number.isInteger(answer.selectedOptionIndex) ||
          answer.selectedOptionIndex < 0 ||
          answer.selectedOptionIndex >= question.options.length
        ) {
          const error = new Error(
            "Invalid selected option."
          );
          error.statusCode = 400;
          throw error;
        }

        const isCorrect =
          answer.selectedOptionIndex ===
          question.correctOptionIndex;

        if (isCorrect) {
          obtainedMarks += question.marks;
        } else if (quiz.negativeMarking) {
          obtainedMarks -= quiz.negativeMarksPerWrongAnswer;
        }

        return {
          question: question._id,
          selectedOptionIndex: answer.selectedOptionIndex,
        };
      });

      obtainedMarks = Math.max(0, obtainedMarks);

      const percentage =
        attempt.totalMarks > 0
          ? Number(
              ((obtainedMarks / attempt.totalMarks) * 100).toFixed(2)
            )
          : 0;

      attempt.answers = evaluatedAnswers;
      attempt.obtainedMarks = obtainedMarks;
      attempt.percentage = percentage;
      attempt.isPassed = obtainedMarks >= quiz.passingMarks;
      attempt.status = "evaluated";
      attempt.submittedAt = now;

      await attempt.save({ session });

      result = {
        attemptId: attempt._id,
        obtainedMarks,
        totalMarks: attempt.totalMarks,
        percentage,
        isPassed: attempt.isPassed,
        submittedAt: attempt.submittedAt,
        status: attempt.status,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// GET STUDENT QUIZ ATTEMPT RESULT

export const getQuizAttemptResult = async ({
  attemptId,
  studentId,
}) => {
  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    student: studentId,
  })
    .populate("quiz", "title description totalMarks passingMarks duration")
    .select(
      "quiz student startedAt submittedAt status obtainedMarks totalMarks percentage isPassed createdAt updatedAt"
    )
    .lean();

  if (!attempt) {
    const error = new Error("Quiz attempt not found.");
    error.statusCode = 404;
    throw error;
  }

  if (attempt.status !== "evaluated") {
    const error = new Error(
      "Quiz result is not available yet. Please submit your quiz first."
    );
    error.statusCode = 400;
    throw error;
  }

  if (!attempt.quiz) {
    const error = new Error("Associated quiz not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    attemptId: attempt._id,
    quiz: {
      id: attempt.quiz._id,
      title: attempt.quiz.title,
      description: attempt.quiz.description,
      duration: attempt.quiz.duration,
    },
    result: {
      obtainedMarks: attempt.obtainedMarks,
      totalMarks: attempt.totalMarks,
      passingMarks: attempt.quiz.passingMarks,
      percentage: attempt.percentage,
      isPassed: attempt.isPassed,
      status: attempt.status,
    },
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
  };
};

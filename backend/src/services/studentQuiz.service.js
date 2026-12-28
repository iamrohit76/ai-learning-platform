
import mongoose from "mongoose";

import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { sendQuizResultEmail } from "./email.service.js";
import { awardReward, updateLearningStreak } from "./gamification.service.js";
import { checkAndUnlockAchievements } from "./achievement.service.js";
import { createNotification } from "./notification.service.js";

// ==========================================
// COMMON HELPERS
// ==========================================

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const createExpiredAttemptError = (attemptId) => {
  const error = createError(
    "Your quiz time has expired. Your saved answers have been evaluated.",
    409
  );
  error.attemptId = attemptId.toString();
  return error;
};

const getAvailableQuiz = async (quizId) => {
  const now = new Date();

  return Quiz.findOne({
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
};

// ==========================================
// CHECK COURSE ENROLLMENT
// ==========================================

const checkCourseEnrollment = async (quiz, studentId) => {
  if (!quiz.course) return true;

  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: quiz.course,
    status: { $in: ["active", "completed"] },
  }).lean();

  if (!enrollment) {
    throw createError(
      "You must be enrolled in this course to attempt its quiz.",
      403
    );
  }

  return true;
};

// ==========================================
// SHUFFLE QUESTIONS
// ==========================================

const shuffleArray = (items) => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
};

// ==========================================
const getQuizSnapshot = (quiz) => ({
  title: quiz.title,
  description: quiz.description || "",
  duration: quiz.duration,
  totalMarks: quiz.totalMarks,
  passingMarks: quiz.passingMarks,
  showResultImmediately: quiz.showResultImmediately !== false,
  negativeMarking: Boolean(quiz.negativeMarking),
  negativeMarksPerWrongAnswer: quiz.negativeMarksPerWrongAnswer || 0,
  rewardXP: quiz.rewardXP || 0,
  rewardPoints: quiz.rewardPoints || 0,
  passBonusXP: quiz.passBonusXP || 0,
  passBonusPoints: quiz.passBonusPoints || 0,
  highScoreThreshold: quiz.highScoreThreshold ?? 90,
  highScoreBonusXP: quiz.highScoreBonusXP || 0,
  highScoreBonusPoints: quiz.highScoreBonusPoints || 0,
});

const toQuestionSnapshot = (question) => ({
  question: question._id,
  questionText: question.questionText,
  questionType: question.questionType,
  options: question.options.map((option) => ({ text: option.text })),
  correctOptionIndex: question.correctOptionIndex,
  correctOptionIndices: question.correctOptionIndices,
  marks: question.marks,
  explanation: question.explanation || "",
  topic: question.topic || "General",
  order: question.order,
});

const toStudentQuestion = (question) => ({
  _id: question.question ?? question._id,
  questionText: question.questionText,
  questionType: question.questionType,
  options: question.options,
  marks: question.marks,
  order: question.order,
});

const getAttemptQuestions = async (attempt, quiz, session) => {
  if (attempt.questionSnapshot?.length) {
    return attempt.questionSnapshot;
  }

  let questions = await Question.find({ quiz: quiz._id })
    .sort({ order: 1 })
    .session(session || null)
    .lean();

  if (Array.isArray(attempt.questionOrder) && attempt.questionOrder.length) {
    const questionMap = new Map(
      questions.map((question) => [question._id.toString(), question])
    );
    questions = attempt.questionOrder
      .map((id) => questionMap.get(id.toString()))
      .filter(Boolean);
  } else if (quiz.shuffleQuestions) {
    questions = shuffleArray(questions);
  }

  return questions.map(toQuestionSnapshot);
};

const getAttemptDeadline = (attempt, quiz) =>
  attempt.expiresAt ||
  new Date(
    new Date(attempt.startedAt).getTime() +
      (attempt.quizSnapshot?.duration ?? quiz.duration) * 60 * 1000
  );

const toSavedAnswers = (answers = []) =>
  answers.map((answer) => ({
    questionId: answer.question?.toString?.() ?? answer.questionId,
    ...(Array.isArray(answer.selectedOptionIndices)
      ? { selectedOptionIndices: answer.selectedOptionIndices }
      : { selectedOptionIndex: answer.selectedOptionIndex }),
  }));

const buildAttemptResponse = async ({
  attempt,
  quiz,
  isExistingAttempt,
}) => {
  const questions = await getAttemptQuestions(attempt, quiz);
  if (!attempt.questionSnapshot?.length) {
    attempt.questionSnapshot = questions;
    attempt.questionOrder = questions.map((question) => question.question);
  }
  if (!attempt.quizSnapshot) attempt.quizSnapshot = getQuizSnapshot(quiz);
  if (!attempt.expiresAt) attempt.expiresAt = getAttemptDeadline(attempt, quiz);
  if (attempt.isModified()) await attempt.save();

  return {
    attempt,
    quiz: {
      id: quiz._id,
      title: attempt.quizSnapshot.title,
      duration: attempt.quizSnapshot.duration,
      totalMarks: attempt.totalMarks,
    },
    questions: questions.map(toStudentQuestion),
    answers: toSavedAnswers(attempt.answers),
    expiresAt: getAttemptDeadline(attempt, quiz),
    isExistingAttempt,
  };
};

// ==========================================
// GET PUBLISHED QUIZZES
// ==========================================

export const getPublishedQuizzes = async ({
  studentId,
  quizId,
  page = 1,
  limit = 10,
}) => {
  const now = new Date();

  const [enrollments, activeAttempts] = await Promise.all([
    Enrollment.find({
      student: studentId,
      status: { $in: ["active", "completed"] },
    })
      .select("course")
      .lean(),
    QuizAttempt.find({ student: studentId, status: "in_progress" })
      .select("quiz")
      .lean(),
  ]);
  const enrolledCourseIds = enrollments.map((item) => item.course);
  const activeQuizIds = activeAttempts.map((item) => item.quiz);
  const courseAccess = [
    { course: { $in: enrolledCourseIds } },
    { course: null },
    { course: { $exists: false } },
  ];
  const availableBySchedule = {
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
  const filter = {
    ...(quizId ? { _id: quizId } : {}),
    $and: [
      { $or: [availableBySchedule, { _id: { $in: activeQuizIds } }] },
      { $or: courseAccess },
    ],
  };

  const skip = (page - 1) * limit;

  const [quizzes, totalQuizzes] = await Promise.all([
    Quiz.find(filter)
      .select(
        "title description instructions maxAttempts course instructor duration totalMarks passingMarks negativeMarking negativeMarksPerWrongAnswer startDate endDate createdAt"
      )
      .populate("instructor", "name")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Quiz.countDocuments(filter),
  ]);

  const quizIds = quizzes.map((quiz) => quiz._id);

  const [questionCounts, attemptCounts] = await Promise.all([
    Question.aggregate([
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
    ]),
    QuizAttempt.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
          quiz: { $in: quizIds },
        },
      },
      {
        $group: {
          _id: "$quiz",
          total: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countMap = new Map(
    questionCounts.map((item) => [
      item._id.toString(),
      item.total,
    ])
  );
  const attemptCountMap = new Map(
    attemptCounts.map((item) => [item._id.toString(), item.total])
  );
  const activeAttemptMap = new Map(
    activeAttempts.map((attempt) => [
      attempt.quiz.toString(),
      attempt._id.toString(),
    ])
  );

  return {
    quizzes: quizzes.map((quiz) => {
      const attemptsUsed = attemptCountMap.get(quiz._id.toString()) || 0;
      return {
        ...quiz,
        maxAttempts: quiz.maxAttempts ?? null,
        totalQuestions: countMap.get(quiz._id.toString()) || 0,
        attemptsUsed,
        remainingAttempts: quiz.maxAttempts === null || quiz.maxAttempts === undefined
          ? null
          : Math.max(0, quiz.maxAttempts - attemptsUsed),
        activeAttemptId: activeAttemptMap.get(quiz._id.toString()) || null,
      };
    }),

    pagination: {
      currentPage: page,
      limit,
      totalQuizzes,
      totalPages: Math.ceil(totalQuizzes / limit),
    },
  };
};

// ==========================================
// START QUIZ ATTEMPT
// ==========================================

const resumeAttempt = async (attempt, quiz, studentId) => {
  if (attempt.status !== "in_progress") {
    throw createError("This quiz attempt is no longer active.", 409);
  }

  await checkCourseEnrollment(quiz, studentId);
  const expiresAt = getAttemptDeadline(attempt, quiz);
  if (Date.now() >= expiresAt.getTime()) {
    await expireQuizAttempt({ attemptId: attempt._id, studentId });
    throw createExpiredAttemptError(attempt._id);
  }

  const response = await buildAttemptResponse({
    attempt,
    quiz,
    isExistingAttempt: true,
  });
  if (response.questions.length === 0) {
    throw createError("No questions are available for this quiz.");
  }
  return response;
};

export const resumeQuizAttempt = async ({ attemptId, studentId }) => {
  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    student: studentId,
  });
  if (!attempt) throw createError("Quiz attempt not found.", 404);

  const quiz = await Quiz.findById(attempt.quiz).lean();
  if (!quiz) throw createError("Quiz not found.", 404);

  return resumeAttempt(attempt, quiz, studentId);
};

export const startQuizAttempt = async ({ quizId, studentId }) => {
  const existingAttempt = await QuizAttempt.findOne({
    quiz: quizId,
    student: studentId,
    status: "in_progress",
  });
  if (existingAttempt) {
    const existingQuiz = await Quiz.findById(existingAttempt.quiz).lean();
    if (!existingQuiz) throw createError("Quiz not found.", 404);
    return resumeAttempt(existingAttempt, existingQuiz, studentId);
  }

  const quiz = await getAvailableQuiz(quizId);
  if (!quiz) return null;
  await checkCourseEnrollment(quiz, studentId);

  const attemptsUsed = await QuizAttempt.countDocuments({
    quiz: quiz._id,
    student: studentId,
  });
  if (quiz.maxAttempts !== null && quiz.maxAttempts !== undefined && attemptsUsed >= quiz.maxAttempts) {
    throw createError("You have reached the maximum number of attempts for this quiz.", 409);
  }

  let questions = await Question.find({ quiz: quiz._id })
    .sort({ order: 1 })
    .lean();
  if (quiz.shuffleQuestions) questions = shuffleArray(questions);
  if (questions.length === 0) {
    throw createError("This quiz does not contain any questions.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + quiz.duration * 60 * 1000);
  const snapshots = questions.map(toQuestionSnapshot);
  try {
    const attempt = await QuizAttempt.create({
      quiz: quiz._id,
      student: studentId,
      startedAt: now,
      expiresAt,
      attemptNumber: attemptsUsed + 1,
      quizSnapshot: getQuizSnapshot(quiz),
      questionSnapshot: snapshots,
      status: "in_progress",
      totalMarks: quiz.totalMarks,
      questionOrder: snapshots.map((question) => question.question),
      answers: [],
    });

    return buildAttemptResponse({
      attempt,
      quiz,
      isExistingAttempt: false,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const activeAttempt = await QuizAttempt.findOne({
      quiz: quizId,
      student: studentId,
      status: "in_progress",
    });
    if (!activeAttempt) throw error;
    const activeQuiz = await Quiz.findById(activeAttempt.quiz).lean();
    if (!activeQuiz) throw createError("Quiz not found.", 404);
    return resumeAttempt(activeAttempt, activeQuiz, studentId);
  }
};

// ==========================================
// EVALUATE QUIZ ANSWERS
// ==========================================

export const evaluateAnswers = ({
  questions,
  answers,
  quiz,
  totalMarks,
}) => {
  const questionMap = new Map(questions.map((question) => [
    (question._id ?? question.question).toString(),
    question,
  ]));
  const answerMap = new Map();
  const submittedQuestionIds = new Set();
  const evaluatedAnswers = [];

  for (const answer of answers) {
    const questionId = answer.questionId.toString();
    if (submittedQuestionIds.has(questionId)) {
      throw createError("Duplicate question answers are not allowed.");
    }
    submittedQuestionIds.add(questionId);

    const question = questionMap.get(questionId);
    if (!question) throw createError("An invalid question was submitted.");

    if (question.questionType === "multiple_select") {
      const selected = answer.selectedOptionIndices;
      if (
        !Array.isArray(selected) ||
        selected.length > question.options.length ||
        new Set(selected).size !== selected.length ||
        selected.some((index) =>
          !Number.isInteger(index) || index < 0 || index >= question.options.length
        )
      ) {
        throw createError("Invalid selected options.");
      }
      if (selected.length === 0) continue;

      const correct = question.correctOptionIndices || [];
      const isCorrect = selected.length === correct.length &&
        selected.every((index) => correct.includes(index));
      answerMap.set(questionId, {
        selectedOptionIndices: selected,
        isCorrect,
      });
      evaluatedAnswers.push({
        question: question._id ?? question.question,
        selectedOptionIndices: selected,
      });
    } else {
      if (
        answer.selectedOptionIndices !== undefined ||
        !Number.isInteger(answer.selectedOptionIndex) ||
        answer.selectedOptionIndex < 0 ||
        answer.selectedOptionIndex >= question.options.length
      ) {
        throw createError("Invalid selected option.");
      }
      const isCorrect = answer.selectedOptionIndex === question.correctOptionIndex;
      answerMap.set(questionId, {
        selectedOptionIndex: answer.selectedOptionIndex,
        isCorrect,
      });
      evaluatedAnswers.push({
        question: question._id ?? question.question,
        selectedOptionIndex: answer.selectedOptionIndex,
      });
    }
  }

  let obtainedMarks = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;
  const resultDetails = questions.map((question) => {
    const questionId = (question._id ?? question.question).toString();
    const answer = answerMap.get(questionId);
    let marksAwarded = 0;
    if (answer) {
      if (answer.isCorrect) {
        marksAwarded = question.marks;
        correctAnswers++;
      } else {
        wrongAnswers++;
        if (quiz.negativeMarking) {
          marksAwarded = -quiz.negativeMarksPerWrongAnswer;
        }
      }
    }
    obtainedMarks += marksAwarded;
    return {
      question: question._id ?? question.question,
      questionText: question.questionText,
      questionType: question.questionType,
      options: question.options.map((option) => ({ text: option.text })),
      selectedOptionIndex: answer?.selectedOptionIndex,
      selectedOptionIndices: answer?.selectedOptionIndices,
      correctOptionIndex: question.correctOptionIndex,
      correctOptionIndices: question.correctOptionIndices,
      marks: question.marks,
      marksAwarded,
      explanation: question.explanation || "",
      isCorrect: Boolean(answer?.isCorrect),
      isAnswered: Boolean(answer),
    };
  });

  const unanswered = questions.length - correctAnswers - wrongAnswers;
  obtainedMarks = Math.max(0, obtainedMarks);

  const percentage =
    totalMarks > 0
      ? Number(
          ((obtainedMarks / totalMarks) * 100).toFixed(2)
        )
      : 0;

  return {
    evaluatedAnswers,
    obtainedMarks,
    totalMarks,
    percentage,
    isPassed: obtainedMarks >= quiz.passingMarks,
    correctAnswers,
    wrongAnswers,
    unanswered,
    totalQuestions: questions.length,
    resultDetails,
  };
};

// SAVE A SINGLE ANSWER DURING AN ACTIVE ATTEMPT
export const saveQuizAnswer = async ({
  attemptId,
  studentId,
  questionId,
  selectedOptionIndex,
  selectedOptionIndices,
}) => {
  const session = await mongoose.startSession();
  let expired = false;
  let questionType;
  try {
    await session.withTransaction(async () => {
      const attempt = await QuizAttempt.findOne({ _id: attemptId, student: studentId, status: "in_progress" }).session(session);
      if (!attempt) throw createError("Active quiz attempt not found.", 404);
      const quiz = await Quiz.findById(attempt.quiz).session(session).lean();
      if (!quiz) throw createError("Quiz not found.", 404);
      const expiresAt = getAttemptDeadline(attempt, quiz);
      if (Date.now() >= expiresAt.getTime()) {
        expired = true;
        return;
      }
      let question = attempt.questionSnapshot?.find(
        (item) => item.question.toString() === questionId
      );
      if (!question) {
        question = await Question.findOne({ _id: questionId, quiz: attempt.quiz })
          .select("options questionType")
          .session(session)
          .lean();
      }
      if (!question) throw createError("Question does not belong to this quiz.", 400);
      questionType = question.questionType;
      if (question.questionType === "multiple_select") {
        if (
          !Array.isArray(selectedOptionIndices) ||
          selectedOptionIndices.length > question.options.length ||
          new Set(selectedOptionIndices).size !== selectedOptionIndices.length ||
          selectedOptionIndices.some(
            (index) =>
              !Number.isInteger(index) ||
              index < 0 ||
              index >= question.options.length
          )
        ) {
          throw createError("Invalid selected options.", 400);
        }
      } else if (
        selectedOptionIndices !== undefined ||
        !Number.isInteger(selectedOptionIndex) ||
        selectedOptionIndex < 0 ||
        selectedOptionIndex >= question.options.length
      ) {
        throw createError("Invalid selected option.", 400);
      }
      if (attempt.questionOrder?.length && !attempt.questionOrder.some((id) => id.toString() === questionId)) {
        throw createError("Question is not part of this attempt.", 400);
      }
      const answerIndex = attempt.answers.findIndex((answer) => answer.question.toString() === questionId);
      const answerFields = question.questionType === "multiple_select"
        ? { selectedOptionIndices }
        : { selectedOptionIndex };
      if (question.questionType === "multiple_select" && selectedOptionIndices.length === 0) {
        if (answerIndex >= 0) attempt.answers.splice(answerIndex, 1);
      } else if (answerIndex >= 0) {
        attempt.answers[answerIndex].selectedOptionIndex = undefined;
        attempt.answers[answerIndex].selectedOptionIndices = undefined;
        Object.assign(attempt.answers[answerIndex], answerFields);
      } else {
        attempt.answers.push({ question: questionId, ...answerFields });
      }
      await attempt.save({ session });
    });
  } finally {
    await session.endSession();
  }
  if (expired) {
    await expireQuizAttempt({ attemptId, studentId });
    throw createError("Quiz time expired. Saved answers were evaluated.", 409);
  }
  return {
    questionId,
    ...(questionType === "multiple_select"
      ? { selectedOptionIndices }
      : { selectedOptionIndex }),
    savedAt: new Date(),
  };
};

// ==========================================
// COMMON INTERNAL SUBMISSION HELPER
// ==========================================

const evaluateAndSaveAttempt = async ({
  attempt,
  quiz,
  answers,
  session,
  expired = false,
}) => {
  const questions = await getAttemptQuestions(attempt, quiz, session);

  if (questions.length === 0) {
    throw createError(
      "No questions are available for evaluation."
    );
  }

  const quizSnapshot = attempt.quizSnapshot || getQuizSnapshot(quiz);
  const result = evaluateAnswers({
    questions,
    answers,
    quiz: quizSnapshot,
    totalMarks: attempt.totalMarks,
  });

  attempt.quizSnapshot = quizSnapshot;
  attempt.questionSnapshot = questions;
  attempt.questionOrder = questions.map((question) => question.question);
  attempt.answers = result.evaluatedAnswers;
  attempt.obtainedMarks = result.obtainedMarks;
  attempt.totalMarks = result.totalMarks;
  attempt.percentage = result.percentage;
  attempt.isPassed = result.isPassed;
  attempt.correctAnswers = result.correctAnswers;
  attempt.wrongAnswers = result.wrongAnswers;
  attempt.unanswered = result.unanswered;
  attempt.totalQuestions = result.totalQuestions;
  attempt.resultDetails = result.resultDetails;

  attempt.status = expired ? "expired" : "evaluated";
  attempt.submittedAt = new Date();

  await attempt.save({ session });

  return {
    attemptId: attempt._id,
    obtainedMarks: result.obtainedMarks,
    totalMarks: result.totalMarks,
    percentage: result.percentage,
    isPassed: result.isPassed,
    correctAnswers: result.correctAnswers,
    wrongAnswers: result.wrongAnswers,
    unanswered: result.unanswered,
    totalQuestions: result.totalQuestions,
    passingMarks: quizSnapshot.passingMarks,
    attemptNumber: attempt.attemptNumber,
    timeTakenSeconds: Math.max(
      0,
      Math.floor((attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 1000)
    ),
    submittedAt: attempt.submittedAt,
    status: attempt.status,
  };
};

const applyCompletedAttemptEffects = async ({ attempt, quiz }) => {
  const settings = attempt.quizSnapshot || getQuizSnapshot(quiz);
  const sourceId = attempt._id;
  const studentId = attempt.student?._id ?? attempt.student;
  const courseId = quiz.course?._id ?? quiz.course ?? null;
  const rewards = [
    {
      suffix: "completion",
      xp: settings.rewardXP || 0,
      points: settings.rewardPoints || 0,
      description: `Completed quiz: ${settings.title}`,
    },
    ...(attempt.isPassed
      ? [{
          suffix: "pass",
          xp: settings.passBonusXP || 0,
          points: settings.passBonusPoints || 0,
          description: `Passed quiz: ${settings.title}`,
        }]
      : []),
    ...(attempt.percentage >= (settings.highScoreThreshold ?? 90)
      ? [{
          suffix: "high-score",
          xp: settings.highScoreBonusXP || 0,
          points: settings.highScoreBonusPoints || 0,
          description: `High score on quiz: ${settings.title}`,
        }]
      : []),
  ];

  for (const reward of rewards) {
    if (reward.xp === 0 && reward.points === 0) continue;
    await awardReward({
      studentId,
      eventKey: `quiz:${attempt._id}:${reward.suffix}`,
      sourceType: "quiz",
      sourceId,
      courseId,
      xp: reward.xp,
      points: reward.points,
      description: reward.description,
    });
  }

  await updateLearningStreak(studentId);
  await checkAndUnlockAchievements(studentId);

  const notificationFilter = {
    recipient: studentId,
    relatedId: attempt._id,
    relatedModel: "QuizAttempt",
    type: "quiz",
  };
  if (!(await Notification.exists(notificationFilter))) {
    try {
      await createNotification({
        ...notificationFilter,
        title: settings.showResultImmediately ? "Quiz result is ready" : "Quiz submitted",
        message: settings.showResultImmediately
          ? `Your result for "${settings.title}" is ${attempt.percentage}%.`
          : `Your attempt for "${settings.title}" was submitted. Results are currently hidden.`,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
};

// ==========================================
// EXPIRE QUIZ ATTEMPT AND SAVE ITS SCORE
// ==========================================

export const expireQuizAttempt = async ({
  attemptId,
  studentId,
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
        throw createError(
          "Quiz attempt not found.",
          404
        );
      }

      // Return the existing evaluation if already processed.
      if (attempt.status === "expired") {
        result = {
          attemptId: attempt._id,
          obtainedMarks: attempt.obtainedMarks,
          totalMarks: attempt.totalMarks,
          percentage: attempt.percentage,
          isPassed: attempt.isPassed,
          submittedAt: attempt.submittedAt,
          status: attempt.status,
        };

        return;
      }

      if (attempt.status !== "in_progress") {
        throw createError(
          "This quiz attempt is no longer active."
        );
      }

      const quiz = await Quiz.findById(
        attempt.quiz
      ).session(session);

      if (!quiz) {
        throw createError("Quiz not found.", 404);
      }

      const expiresAt = getAttemptDeadline(attempt, quiz);

      if (new Date() < expiresAt) {
        throw createError(
          "This quiz attempt has not expired yet."
        );
      }

      const savedAnswers = attempt.answers.map(
        (answer) => ({
          questionId: answer.question,
          ...(Array.isArray(answer.selectedOptionIndices)
            ? { selectedOptionIndices: answer.selectedOptionIndices }
            : { selectedOptionIndex: answer.selectedOptionIndex }),
        })
      );

      result = await evaluateAndSaveAttempt({
        attempt,
        quiz,
        answers: savedAnswers,
        session,
        expired: true,
      });
    });

    if (result?.status === "expired") {
      const attempt = await QuizAttempt.findOne({ _id: attemptId, student: studentId });
      const quiz = attempt ? await Quiz.findById(attempt.quiz).lean() : null;
      if (attempt && quiz) await applyCompletedAttemptEffects({ attempt, quiz });
    }
    return result;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// SUBMIT AND EVALUATE QUIZ ATTEMPT
// ==========================================

export const submitQuizAttempt = async ({
  attemptId,
  studentId,
  answers,
}) => {
  const session = await mongoose.startSession();
  let result = null;
  let completedAttempt = null;
  let completedQuiz = null;
  let wasAlreadyEvaluated = false;

  try {
    await session.withTransaction(async () => {
      const attempt = await QuizAttempt.findOne({
        _id: attemptId,
        student: studentId,
      }).session(session);

      if (!attempt) {
        throw createError(
          "Quiz attempt not found.",
          404
        );
      }

      const quiz = await Quiz.findById(
        attempt.quiz
      ).session(session);

      if (!quiz) {
        throw createError("Quiz not found.", 404);
      }

      completedAttempt = attempt;
      completedQuiz = quiz;
      if (["evaluated", "expired"].includes(attempt.status)) {
        wasAlreadyEvaluated = true;
        result = {
          attemptId: attempt._id,
          obtainedMarks: attempt.obtainedMarks,
          totalMarks: attempt.totalMarks,
          percentage: attempt.percentage,
          isPassed: attempt.isPassed,
          correctAnswers: attempt.correctAnswers,
          wrongAnswers: attempt.wrongAnswers,
          unanswered: attempt.unanswered,
          totalQuestions: attempt.totalQuestions,
          passingMarks: attempt.quizSnapshot?.passingMarks ?? quiz.passingMarks,
          attemptNumber: attempt.attemptNumber,
          submittedAt: attempt.submittedAt,
          status: attempt.status,
          resultAvailable: attempt.quizSnapshot?.showResultImmediately ?? quiz.showResultImmediately !== false,
        };
        return;
      }

      if (attempt.status !== "in_progress") {
        throw createError("This quiz attempt has already been submitted.", 409);
      }

      const now = new Date();
      const expiresAt = getAttemptDeadline(attempt, quiz);

      if (now >= expiresAt) {
        const savedAnswers = toSavedAnswers(attempt.answers);
        result = await evaluateAndSaveAttempt({
          attempt,
          quiz,
          answers: savedAnswers,
          session,
          expired: true,
        });
      } else {
        result = await evaluateAndSaveAttempt({
          attempt,
          quiz,
          answers,
          session,
        });
      }
      result.resultAvailable = attempt.quizSnapshot?.showResultImmediately ?? quiz.showResultImmediately !== false;
    });
  } finally {
    await session.endSession();
  }

  if (completedAttempt && ["evaluated", "expired"].includes(completedAttempt.status)) {
    await applyCompletedAttemptEffects({
      attempt: completedAttempt,
      quiz: completedQuiz,
    });
  }

  if (result?.resultAvailable && !wasAlreadyEvaluated) {
      try {
        const student = await User.findById(studentId).select("name email").lean();
        const quizTitle = completedAttempt?.quizSnapshot?.title ?? completedQuiz?.title;
        if (student?.email && quizTitle) {
          await sendQuizResultEmail({
            email: student.email,
            name: student.name,
            quizTitle,
            obtainedMarks: result.obtainedMarks,
            totalMarks: result.totalMarks,
            percentage: result.percentage,
            isPassed: result.isPassed,
          });
        }
      } catch (emailErr) {
        console.error("Quiz result email error:", emailErr.message);
      }
  }

  if (result?.status === "expired") {
    return {
      ...result,
      message: "Quiz time expired. Your saved answers were evaluated.",
    };
  }

  return result;
};

// ==========================================
// GET STUDENT QUIZ ATTEMPT HISTORY
// ==========================================

export const getStudentQuizHistory = async ({
  studentId,
  page = 1,
  limit = 15,
}) => {
  const skip = (page - 1) * limit;
  const filter = {
    student: studentId,
    status: { $in: ["submitted", "evaluated", "expired"] },
  };

  const [attempts, total] = await Promise.all([
    QuizAttempt.find(filter)
      .populate({
        path: "quiz",
        select: "title duration totalMarks passingMarks showResultImmediately course",
        populate: { path: "course", select: "title" },
      })
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("quiz quizSnapshot.showResultImmediately status obtainedMarks totalMarks percentage isPassed startedAt submittedAt attemptNumber")
      .lean(),
    QuizAttempt.countDocuments(filter),
  ]);

  for (const attempt of attempts) {
    const visible = attempt.quizSnapshot?.showResultImmediately ?? attempt.quiz?.showResultImmediately;
    delete attempt.quizSnapshot;
    if (attempt.quiz) attempt.quiz.showResultImmediately = Boolean(visible);
    if (!attempt.quiz || !visible) {
      delete attempt.obtainedMarks;
      delete attempt.percentage;
      delete attempt.isPassed;
    }
  }

  return {
    attempts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

// ==========================================
// GET STUDENT QUIZ ATTEMPT RESULT
// ==========================================

export const getQuizAttemptResult = async ({
  attemptId,
  studentId,
}) => {
  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    student: studentId,
  })
    .populate(
      "quiz",
      "title description totalMarks passingMarks duration showResultImmediately"
    )
    .populate("student", "name")
    .select(
      "quiz student startedAt expiresAt submittedAt status answers obtainedMarks totalMarks percentage isPassed quizSnapshot resultDetails correctAnswers wrongAnswers unanswered totalQuestions attemptNumber createdAt updatedAt"
    )
    .lean();

  if (!attempt) {
    throw createError(
      "Quiz attempt not found.",
      404
    );
  }

  if (
    attempt.status === "in_progress" &&
    attempt.quiz &&
    Date.now() >= getAttemptDeadline(attempt, attempt.quiz).getTime()
  ) {
    await expireQuizAttempt({ attemptId, studentId });
    return getQuizAttemptResult({ attemptId, studentId });
  }

  if (
    !["evaluated", "expired"].includes(attempt.status)
  ) {
    throw createError(
      "Quiz result is not available yet. Please submit your quiz first."
    );
  }

  if (!attempt.quiz) {
    throw createError(
      "Associated quiz not found.",
      404
    );
  }

  await applyCompletedAttemptEffects({ attempt, quiz: attempt.quiz });

  if (!(attempt.quizSnapshot?.showResultImmediately ?? attempt.quiz.showResultImmediately)) {
    throw createError(
      "The instructor has disabled immediate result visibility.",
      403
    );
  }

  let correctAnswers = attempt.correctAnswers;
  let wrongAnswers = attempt.wrongAnswers;
  let unanswered = attempt.unanswered;
  let totalQuestions = attempt.totalQuestions;
  let resultDetails = attempt.resultDetails || [];

  if (!totalQuestions) {
    const questions = await Question.find({ quiz: attempt.quiz._id })
      .select("_id questionText questionType options marks explanation correctOptionIndex correctOptionIndices")
      .lean();
    const answerMap = new Map(attempt.answers.map((answer) => [
      answer.question.toString(), answer,
    ]));
    correctAnswers = 0;
    wrongAnswers = 0;
    for (const question of questions) {
      const answer = answerMap.get(question._id.toString());
      if (!answer) continue;
      const isCorrect = question.questionType === "multiple_select"
        ? Array.isArray(answer.selectedOptionIndices) &&
          answer.selectedOptionIndices.length === question.correctOptionIndices?.length &&
          answer.selectedOptionIndices.every((index) => question.correctOptionIndices.includes(index))
        : answer.selectedOptionIndex === question.correctOptionIndex;
      if (isCorrect) correctAnswers++;
      else wrongAnswers++;
    }
    totalQuestions = questions.length;
    unanswered = Math.max(0, totalQuestions - correctAnswers - wrongAnswers);
    resultDetails = [];
  }

  const quizSnapshot = attempt.quizSnapshot || attempt.quiz;

  return {
    attemptId: attempt._id,

    quiz: {
      id: attempt.quiz._id,
      title: quizSnapshot.title,
      description: quizSnapshot.description,
      duration: quizSnapshot.duration,
    },

    result: {
      obtainedMarks: attempt.obtainedMarks,
      totalMarks: attempt.totalMarks,
      passingMarks: quizSnapshot.passingMarks,
      percentage: attempt.percentage,
      isPassed: attempt.isPassed,
      status: attempt.status,
      correctAnswers,
      wrongAnswers,
      unanswered,
      totalQuestions,
      attemptNumber: attempt.attemptNumber ?? 1,
      timeTakenSeconds: Math.max(
        0,
        Math.floor(
          (new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000
        )
      ),
      studentName: attempt.student?.name || "",
      questions: resultDetails.map((detail) => ({
        questionId: detail.question,
        questionText: detail.questionText,
        questionType: detail.questionType,
        options: detail.options,
        selectedOptionIndex: detail.selectedOptionIndex,
        selectedOptionIndices: detail.selectedOptionIndices,
        correctOptionIndex: detail.correctOptionIndex,
        correctOptionIndices: detail.correctOptionIndices,
        marks: detail.marks,
        marksAwarded: detail.marksAwarded,
        explanation: detail.explanation,
        isCorrect: detail.isCorrect,
        isAnswered: detail.isAnswered,
      })),
    },

    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
  };
};

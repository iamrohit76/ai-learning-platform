import mongoose from "mongoose";
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";
import QuizAttempt from "../models/QuizAttempt.js";

const completedStatuses = ["evaluated", "expired"];

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminQuizzes = async ({
  page = 1,
  limit = 20,
  search = "",
  status,
  courseId,
  instructorId,
} = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (courseId) {
    if (!mongoose.isValidObjectId(courseId)) throw createError("Invalid course ID.", 400);
    filter.course = new mongoose.Types.ObjectId(courseId);
  }
  if (instructorId) {
    if (!mongoose.isValidObjectId(instructorId)) throw createError("Invalid instructor ID.", 400);
    filter.instructor = new mongoose.Types.ObjectId(instructorId);
  }
  if (search) {
    filter.title = new RegExp(escapeRegex(search), "i");
  }

  const skip = (page - 1) * limit;

  const [quizzes, total, summaryQuizzes, summaryAttempts] = await Promise.all([
    Quiz.find(filter)
      .populate("course", "title category status")
      .populate("instructor", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Quiz.countDocuments(filter),
    Quiz.aggregate([
      {
        $group: {
          _id: null,
          totalQuizzes: { $sum: 1 },
          publishedQuizzes: {
            $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
          },
          draftQuizzes: {
            $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] },
          },
        },
      },
    ]),
    QuizAttempt.aggregate([
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          completedAttempts: {
            $sum: { $cond: [{ $in: ["$status", completedStatuses] }, 1, 0] },
          },
          passedAttempts: {
            $sum: {
              $cond: [
                { $and: [{ $in: ["$status", completedStatuses] }, { $eq: ["$isPassed", true] }] },
                1,
                0,
              ],
            },
          },
          averageScore: {
            $avg: { $cond: [{ $in: ["$status", completedStatuses] }, "$percentage", null] },
          },
        },
      },
    ]),
  ]);

  const quizIds = quizzes.map((q) => q._id);

  const [questionCounts, attemptStats] = quizIds.length
    ? await Promise.all([
        Question.aggregate([
          { $match: { quiz: { $in: quizIds } } },
          { $group: { _id: "$quiz", totalQuestions: { $sum: 1 } } },
        ]),
        QuizAttempt.aggregate([
          { $match: { quiz: { $in: quizIds } } },
          {
            $group: {
              _id: "$quiz",
              totalAttempts: { $sum: 1 },
              inProgressAttempts: {
                $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] },
              },
              completedAttempts: {
                $sum: { $cond: [{ $in: ["$status", completedStatuses] }, 1, 0] },
              },
              passedAttempts: {
                $sum: {
                  $cond: [
                    { $and: [{ $in: ["$status", completedStatuses] }, { $eq: ["$isPassed", true] }] },
                    1,
                    0,
                  ],
                },
              },
              failedAttempts: {
                $sum: {
                  $cond: [
                    { $and: [{ $in: ["$status", completedStatuses] }, { $eq: ["$isPassed", false] }] },
                    1,
                    0,
                  ],
                },
              },
              averagePercentage: {
                $avg: { $cond: [{ $in: ["$status", completedStatuses] }, "$percentage", null] },
              },
              lastAttemptAt: { $max: "$createdAt" },
            },
          },
        ]),
      ])
    : [[], []];

  const qMap = new Map(questionCounts.map((r) => [r._id.toString(), r.totalQuestions]));
  const aMap = new Map(attemptStats.map((r) => [r._id.toString(), r]));

  const rows = quizzes.map((quiz) => {
    const stats = aMap.get(quiz._id.toString());
    const completed = stats?.completedAttempts ?? 0;
    const passed = stats?.passedAttempts ?? 0;
    return {
      ...quiz,
      totalQuestions: qMap.get(quiz._id.toString()) ?? 0,
      stats: {
        totalAttempts: stats?.totalAttempts ?? 0,
        inProgressAttempts: stats?.inProgressAttempts ?? 0,
        completedAttempts: completed,
        passedAttempts: passed,
        failedAttempts: stats?.failedAttempts ?? 0,
        passPercentage: completed > 0 ? Math.round((passed / completed) * 1000) / 10 : null,
        averagePercentage:
          stats?.averagePercentage != null
            ? Math.round(stats.averagePercentage * 10) / 10
            : null,
        lastAttemptAt: stats?.lastAttemptAt ?? null,
      },
    };
  });

  const sQuiz = summaryQuizzes[0] ?? { totalQuizzes: 0, publishedQuizzes: 0, draftQuizzes: 0 };
  const sAtt = summaryAttempts[0] ?? {
    totalAttempts: 0,
    completedAttempts: 0,
    passedAttempts: 0,
    averageScore: null,
  };

  return {
    quizzes: rows,
    summary: {
      totalQuizzes: sQuiz.totalQuizzes,
      publishedQuizzes: sQuiz.publishedQuizzes,
      draftQuizzes: sQuiz.draftQuizzes,
      totalAttempts: sAtt.totalAttempts,
      completedAttempts: sAtt.completedAttempts,
      overallPassPercentage:
        sAtt.completedAttempts > 0
          ? Math.round((sAtt.passedAttempts / sAtt.completedAttempts) * 1000) / 10
          : null,
      averageScore:
        sAtt.averageScore != null ? Math.round(sAtt.averageScore * 10) / 10 : null,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getAdminQuizMonitoringDetail = async (quizId) => {
  if (!mongoose.isValidObjectId(quizId)) {
    throw createError("Invalid quiz ID.", 400);
  }

  const quiz = await Quiz.findById(quizId)
    .populate("course", "title category status")
    .populate("instructor", "name email")
    .lean();

  if (!quiz) {
    throw createError("Quiz not found.", 404);
  }

  const [questions, recentAttempts, scoreBuckets, statsAgg] = await Promise.all([
    Question.find({ quiz: quiz._id })
      .sort({ order: 1 })
      .select("questionText questionType options correctOptionIndex correctOptionIndices marks topic order")
      .lean(),
    QuizAttempt.find({ quiz: quiz._id })
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .limit(25)
      .select("student status obtainedMarks totalMarks percentage isPassed startedAt submittedAt createdAt")
      .lean(),
    QuizAttempt.aggregate([
      { $match: { quiz: quiz._id, status: { $in: completedStatuses } } },
      {
        $bucket: {
          groupBy: "$percentage",
          boundaries: [0, 25, 50, 75, 90, 101],
          default: "other",
          output: { count: { $sum: 1 } },
        },
      },
    ]),
    QuizAttempt.aggregate([
      { $match: { quiz: quiz._id } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          completedAttempts: {
            $sum: { $cond: [{ $in: ["$status", completedStatuses] }, 1, 0] },
          },
          inProgressAttempts: {
            $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] },
          },
          passedAttempts: {
            $sum: {
              $cond: [
                { $and: [{ $in: ["$status", completedStatuses] }, { $eq: ["$isPassed", true] }] },
                1,
                0,
              ],
            },
          },
          failedAttempts: {
            $sum: {
              $cond: [
                { $and: [{ $in: ["$status", completedStatuses] }, { $eq: ["$isPassed", false] }] },
                1,
                0,
              ],
            },
          },
          averagePercentage: {
            $avg: { $cond: [{ $in: ["$status", completedStatuses] }, "$percentage", null] },
          },
          highestPercentage: {
            $max: { $cond: [{ $in: ["$status", completedStatuses] }, "$percentage", null] },
          },
          lowestPercentage: {
            $min: { $cond: [{ $in: ["$status", completedStatuses] }, "$percentage", null] },
          },
        },
      },
    ]),
  ]);

  const raw = statsAgg[0] ?? {
    totalAttempts: 0,
    completedAttempts: 0,
    inProgressAttempts: 0,
    passedAttempts: 0,
    failedAttempts: 0,
    averagePercentage: null,
    highestPercentage: null,
    lowestPercentage: null,
  };

  const bucketLabels = [
    { key: 0, label: "0–24%" },
    { key: 25, label: "25–49%" },
    { key: 50, label: "50–74%" },
    { key: 75, label: "75–89%" },
    { key: 90, label: "90–100%" },
  ];
  const bucketMap = new Map(scoreBuckets.map((b) => [b._id, b.count]));

  return {
    quiz,
    questions,
    stats: {
      ...raw,
      passPercentage:
        raw.completedAttempts > 0
          ? Math.round((raw.passedAttempts / raw.completedAttempts) * 1000) / 10
          : null,
      averagePercentage:
        raw.averagePercentage != null ? Math.round(raw.averagePercentage * 10) / 10 : null,
    },
    scoreDistribution: bucketLabels.map((item) => ({
      range: item.label,
      count: bucketMap.get(item.key) ?? 0,
    })),
    recentAttempts,
  };
};

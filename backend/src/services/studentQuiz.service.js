
import Quiz from "../models/Quiz.js";
import Question from "../models/Question.js";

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

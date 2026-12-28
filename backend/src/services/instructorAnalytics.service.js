import mongoose from "mongoose";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Progress from "../models/Progress.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import User from "../models/User.js";

const scoredStatuses = ["evaluated", "expired"];
const includedAttemptStatuses = ["submitted", ...scoredStatuses];

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requireOwnedCourse = async (courseId, instructorId) => {
  if (!mongoose.isValidObjectId(courseId)) {
    throw createError("Invalid course ID.", 400);
  }
  const course = await Course.findOne({ _id: courseId, instructor: instructorId })
    .select("title status instructor")
    .lean();
  if (!course) throw createError("Course not found or you are not allowed to view it.", 404);
  return course;
};

const getOwnedCourses = (instructorId) => Course.find({ instructor: instructorId })
  .select("_id title status")
  .sort({ createdAt: -1 })
  .lean();

const getQuizMetrics = async (quizzes) => {
  if (!quizzes.length) return { results: [], recentAttempts: [], questionPerformance: [] };
  const quizIds = quizzes.map((quiz) => quiz._id);
  const [groups, attempts, questionGroups] = await Promise.all([
    QuizAttempt.aggregate([
      { $match: { quiz: { $in: quizIds } } },
      { $group: {
        _id: "$quiz",
        totalAttempts: { $sum: 1 },
        completedAttempts: { $sum: { $cond: [{ $in: ["$status", scoredStatuses] }, 1, 0] } },
        averagePercentage: { $avg: { $cond: [{ $in: ["$status", scoredStatuses] }, "$percentage", null] } },
        passedAttempts: { $sum: { $cond: [{ $and: [{ $in: ["$status", scoredStatuses] }, "$isPassed"] }, 1, 0] } },
        failedAttempts: { $sum: { $cond: [{ $and: [{ $in: ["$status", scoredStatuses] }, { $eq: ["$isPassed", false] }] }, 1, 0] } },
      } },
    ]),
    QuizAttempt.find({ quiz: { $in: quizIds }, status: { $in: includedAttemptStatuses } })
      .select("quiz student status percentage obtainedMarks totalMarks isPassed submittedAt")
      .sort({ submittedAt: -1, updatedAt: -1 })
      .limit(10)
      .populate("student", "name")
      .lean(),
    QuizAttempt.aggregate([
      {
        $match: {
          quiz: { $in: quizIds },
          status: { $in: scoredStatuses },
          resultDetails: { $exists: true, $ne: [] },
        },
      },
      { $unwind: "$resultDetails" },
      {
        $group: {
          _id: {
            quiz: "$quiz",
            question: "$resultDetails.question",
          },
          questionText: { $first: "$resultDetails.questionText" },
          answeredAttempts: {
            $sum: { $cond: ["$resultDetails.isAnswered", 1, 0] },
          },
          correctAnswers: {
            $sum: { $cond: ["$resultDetails.isCorrect", 1, 0] },
          },
        },
      },
    ]),
  ]);
  const groupMap = new Map(groups.map((item) => [item._id.toString(), item]));
  const quizMap = new Map(quizzes.map((quiz) => [quiz._id.toString(), quiz]));
  const results = quizzes.map((quiz) => {
    const stats = groupMap.get(quiz._id.toString());
    return {
      quizId: quiz._id,
      quizTitle: quiz.title,
      courseId: quiz.course?._id ?? quiz.course ?? null,
      courseTitle: quiz.course?.title ?? "Unassigned",
      status: quiz.status,
      totalAttempts: stats?.totalAttempts ?? 0,
      completedAttempts: stats?.completedAttempts ?? 0,
      averagePercentage: stats?.averagePercentage === null || stats?.averagePercentage === undefined ? null : Math.round(stats.averagePercentage * 100) / 100,
      passedAttempts: stats?.passedAttempts ?? 0,
      failedAttempts: stats?.failedAttempts ?? 0,
    };
  });
  const recentAttempts = attempts.map((attempt) => {
    const quiz = quizMap.get(attempt.quiz.toString());
    return {
      quizId: attempt.quiz,
      quizTitle: quiz?.title ?? "Quiz",
      courseTitle: quiz?.course?.title ?? "Unassigned",
      studentName: attempt.student?.name ?? "Student",
      status: attempt.status,
      percentage: attempt.percentage,
      obtainedMarks: attempt.obtainedMarks,
      totalMarks: attempt.totalMarks,
      isPassed: attempt.isPassed,
      submittedAt: attempt.submittedAt,
    };
  });
  const questionPerformance = questionGroups.map((item) => {
    const quiz = quizMap.get(item._id.quiz.toString());
    return {
      quizId: item._id.quiz,
      quizTitle: quiz?.title ?? "Quiz",
      courseTitle: quiz?.course?.title ?? "Unassigned",
      questionId: item._id.question,
      questionText: item.questionText,
      answeredAttempts: item.answeredAttempts,
      correctAnswers: item.correctAnswers,
      accuracy: item.answeredAttempts
        ? Math.round((item.correctAnswers / item.answeredAttempts) * 10000) / 100
        : null,
    };
  });
  return { results, recentAttempts, questionPerformance };
};

const summarizeQuizResults = (results, recentAttempts) => {
  const totalAttempts = results.reduce((sum, quiz) => sum + quiz.totalAttempts, 0);
  const completedAttempts = results.reduce((sum, quiz) => sum + quiz.completedAttempts, 0);
  const evaluated = results.filter((quiz) => quiz.averagePercentage !== null);
  const weightedScore = evaluated.reduce((sum, quiz) => sum + quiz.averagePercentage * quiz.completedAttempts, 0);
  const scoredCount = evaluated.reduce((sum, quiz) => sum + quiz.completedAttempts, 0);
  return {
    totalAttempts,
    completedAttempts,
    averagePercentage: scoredCount ? Math.round(weightedScore / scoredCount * 100) / 100 : null,
    passedAttempts: results.reduce((sum, quiz) => sum + quiz.passedAttempts, 0),
    failedAttempts: results.reduce((sum, quiz) => sum + quiz.failedAttempts, 0),
    recentPerformance: recentAttempts,
    results,
  };
};

export const getInstructorOverview = async (instructorId) => {
  const [courses, quizzes] = await Promise.all([
    getOwnedCourses(instructorId),
    Quiz.find({ instructor: instructorId })
      .select("_id title course status createdAt")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .lean(),
  ]);
  const courseIds = courses.map((course) => course._id);
  const modules = courseIds.length ? await Module.find({ course: { $in: courseIds } }).select("_id") : [];
  const moduleIds = modules.map((module) => module._id);
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setUTCHours(0, 0, 0, 0);
  fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

  const [totalLessons, enrollmentCounts, enrolledStudentIds, recentEnrollmentsRaw, enrollmentTrendAgg, quizMetrics] = await Promise.all([
    moduleIds.length ? Lesson.countDocuments({ module: { $in: moduleIds } }) : 0,
    courseIds.length ? Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]) : [],
    courseIds.length ? Enrollment.distinct("student", {
      course: { $in: courseIds },
      status: { $in: ["active", "completed"] },
    }) : [],
    courseIds.length ? Enrollment.find({ course: { $in: courseIds } })
      .select("student course status enrolledAt createdAt")
      .populate("student", "name email")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean() : [],
    courseIds.length ? Enrollment.aggregate([
      { $match: { course: { $in: courseIds }, createdAt: { $gte: fourteenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]) : [],
    getQuizMetrics(quizzes),
  ]);

  const trendMap = new Map(enrollmentTrendAgg.map((item) => [item._id, item.count]));
  const enrollmentTrend = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(fourteenDaysAgo);
    d.setUTCDate(d.getUTCDate() + idx);
    const date = d.toISOString().slice(0, 10);
    return { date, count: trendMap.get(date) ?? 0 };
  });

  const recentEnrollments = recentEnrollmentsRaw.map((item) => ({
    id: item._id,
    studentName: item.student?.name ?? "Student",
    studentEmail: item.student?.email ?? "",
    courseTitle: item.course?.title ?? "Course",
    status: item.status,
    enrolledAt: item.enrolledAt || item.createdAt,
  }));

  const enrollmentMap = new Map(enrollmentCounts.map((item) => [item._id, item.count]));
  const activeCount = enrollmentMap.get("active") ?? 0;
  const completedCount = enrollmentMap.get("completed") ?? 0;
  const quizAnalytics = summarizeQuizResults(quizMetrics.results, quizMetrics.recentAttempts);

  const weakTopics = quizMetrics.results
    .filter((q) => q.averagePercentage !== null && q.averagePercentage < 70)
    .sort((a, b) => (a.averagePercentage ?? 0) - (b.averagePercentage ?? 0))
    .slice(0, 5);

  // Identify students needing support based on scored quiz attempts across instructor's quizzes
  const quizIds = quizzes.map((q) => q._id);
  const supportAgg = quizIds.length ? await QuizAttempt.aggregate([
    { $match: { quiz: { $in: quizIds }, status: { $in: scoredStatuses } } },
    {
      $group: {
        _id: "$student",
        averagePercentage: { $avg: "$percentage" },
        attempts: { $sum: 1 },
        failedAttempts: { $sum: { $cond: [{ $eq: ["$isPassed", false] }, 1, 0] } },
      },
    },
    { $match: { averagePercentage: { $lt: 60 } } },
    { $sort: { averagePercentage: 1 } },
    { $limit: 6 },
  ]) : [];

  const supportUsers = supportAgg.length
    ? await User.find({ _id: { $in: supportAgg.map((s) => s._id) } }).select("name email").lean()
    : [];
  const supportUserMap = new Map(supportUsers.map((u) => [u._id.toString(), u]));
  const studentsNeedingSupport = supportAgg.map((s) => ({
    studentId: s._id,
    name: supportUserMap.get(s._id.toString())?.name ?? "Student",
    email: supportUserMap.get(s._id.toString())?.email ?? "",
    averagePercentage: Math.round(s.averagePercentage * 100) / 100,
    attempts: s.attempts,
    failedAttempts: s.failedAttempts,
  }));

  return {
    courses: {
      total: courses.length,
      published: courses.filter((course) => course.status === "published").length,
      draft: courses.filter((course) => course.status === "draft").length,
      pending: courses.filter((course) => course.status === "pending").length,
      rejected: courses.filter((course) => course.status === "rejected").length,
      archived: courses.filter((course) => course.status === "archived").length,
      totalModules: modules.length,
      totalLessons,
    },
    enrollments: {
      totalStudents: enrolledStudentIds.length,
      totalEnrollments: activeCount + completedCount,
      active: activeCount,
      completed: completedCount,
    },
    enrollmentTrend,
    recentEnrollments,
    quizzes: {
      total: quizzes.length,
      published: quizzes.filter((quiz) => quiz.status === "published").length,
      draft: quizzes.filter((quiz) => quiz.status === "draft").length,
      archived: quizzes.filter((quiz) => quiz.status === "archived").length,
      ...quizAnalytics,
      questionPerformance: quizMetrics.questionPerformance,
      weakTopics,
      studentsNeedingSupport,
    },
  };
};

export const getInstructorCourseAnalytics = async (courseId, instructorId) => {
  const course = await requireOwnedCourse(courseId, instructorId);
  const quizzes = await Quiz.find({ instructor: instructorId, course: course._id })
    .select("_id title course status createdAt")
    .populate("course", "title")
    .sort({ createdAt: -1 })
    .lean();
  const [modules, enrollments, quizMetrics] = await Promise.all([
    Module.find({ course: course._id, isPublished: true }).select("_id").lean(),
    Enrollment.find({ course: course._id, status: { $in: ["active", "completed"] } })
      .select("student status")
      .lean(),
    getQuizMetrics(quizzes),
  ]);
  const moduleIds = modules.map((module) => module._id);
  const lessonIds = moduleIds.length ? await Lesson.find({ module: { $in: moduleIds }, isPublished: true }).distinct("_id") : [];
  const studentIds = enrollments.map((enrollment) => enrollment.student);
  const progress = studentIds.length && lessonIds.length ? await Progress.aggregate([
    { $match: { course: course._id, student: { $in: studentIds }, lesson: { $in: lessonIds }, isCompleted: true } },
    { $group: { _id: "$student", completedLessons: { $sum: 1 }, lastActivityAt: { $max: "$lastAccessedAt" } } },
  ]) : [];
  const progressMap = new Map(progress.map((item) => [item._id.toString(), item]));
  const totalLessons = lessonIds.length;
  const progressPercentages = enrollments
    .filter((enrollment) => totalLessons > 0)
    .map((enrollment) => Math.min(100, Math.round(((progressMap.get(enrollment.student.toString())?.completedLessons ?? 0) / totalLessons) * 100)));
  const quizAnalytics = summarizeQuizResults(quizMetrics.results, quizMetrics.recentAttempts);
  const active = enrollments.filter((enrollment) => enrollment.status === "active").length;
  const completed = enrollments.filter((enrollment) => enrollment.status === "completed").length;
  const inProgress = enrollments.filter((enrollment) => enrollment.status === "active" && (progressMap.get(enrollment.student.toString())?.completedLessons ?? 0) > 0).length;
  const completedLessons = progress.reduce((sum, item) => sum + item.completedLessons, 0);

  return {
    course: { courseId: course._id, title: course.title, status: course.status },
    enrollments: { total: enrollments.length, active, completed, inProgress },
    progress: {
      totalLessons,
      completedLessons,
      averageCompletionPercentage: progressPercentages.length ? Math.round(progressPercentages.reduce((sum, value) => sum + value, 0) / progressPercentages.length * 100) / 100 : null,
    },
    quizzes: {
      total: quizzes.length,
      published: quizzes.filter((quiz) => quiz.status === "published").length,
      draft: quizzes.filter((quiz) => quiz.status === "draft").length,
      ...quizAnalytics,
      questionPerformance: quizMetrics.questionPerformance,
    },
  };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getInstructorCourseStudents = async ({ courseId, instructorId, page, limit, status, search }) => {
  const course = await requireOwnedCourse(courseId, instructorId);
  const filter = {
    course: course._id,
    status: status || { $in: ["active", "completed"] },
  };

  if (search) {
    const matchingStudents = await User.find({
      role: "student",
      $or: [
        { name: { $regex: escapeRegex(search), $options: "i" } },
        { email: { $regex: escapeRegex(search), $options: "i" } },
      ],
    }).distinct("_id");
    filter.student = { $in: matchingStudents };
  }

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments(filter),
    Enrollment.find(filter)
      .populate("student", "name email")
      .sort({ enrolledAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  const modules = await Module.find({ course: course._id, isPublished: true }).select("_id").lean();
  const moduleIds = modules.map((module) => module._id);
  const lessonIds = moduleIds.length ? await Lesson.find({ module: { $in: moduleIds }, isPublished: true }).distinct("_id") : [];
  const studentIds = enrollments.map((enrollment) => enrollment.student?._id).filter(Boolean);
  const courseQuizIds = await Quiz.find({ instructor: instructorId, course: course._id }).distinct("_id");
  const [progress, studentAttemptGroups] = await Promise.all([
    studentIds.length && lessonIds.length ? Progress.aggregate([
      { $match: { course: course._id, student: { $in: studentIds }, lesson: { $in: lessonIds } } },
      { $group: {
        _id: "$student",
        completedLessons: { $sum: { $cond: ["$isCompleted", 1, 0] } },
        lastActivityAt: { $max: "$lastAccessedAt" },
      } },
    ]) : [],
    studentIds.length && courseQuizIds.length ? QuizAttempt.aggregate([
      { $match: { student: { $in: studentIds }, quiz: { $in: courseQuizIds } } },
      { $group: {
        _id: "$student",
        totalAttempts: { $sum: 1 },
        scoredAttempts: { $sum: { $cond: [{ $in: ["$status", scoredStatuses] }, 1, 0] } },
        averagePercentage: { $avg: { $cond: [{ $in: ["$status", scoredStatuses] }, "$percentage", null] } },
        passedAttempts: { $sum: { $cond: [{ $and: [{ $in: ["$status", scoredStatuses] }, "$isPassed"] }, 1, 0] } },
        failedAttempts: { $sum: { $cond: [{ $and: [{ $in: ["$status", scoredStatuses] }, { $eq: ["$isPassed", false] }] }, 1, 0] } },
      } },
    ]) : [],
  ]);
  const progressMap = new Map(progress.map((item) => [item._id.toString(), item]));
  const attemptMap = new Map(studentAttemptGroups.map((item) => [item._id.toString(), item]));
  return {
    course: { courseId: course._id, title: course.title },
    students: enrollments.map((enrollment) => {
      const stats = progressMap.get(enrollment.student._id.toString());
      const attemptStats = attemptMap.get(enrollment.student._id.toString());
      return {
        enrollmentId: enrollment._id,
        student: { id: enrollment.student._id, name: enrollment.student.name, email: enrollment.student.email },
        status: enrollment.status,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        completedLessons: stats?.completedLessons ?? 0,
        totalLessons: lessonIds.length,
        completionPercentage: lessonIds.length ? Math.round(((stats?.completedLessons ?? 0) / lessonIds.length) * 100) : null,
        lastProgressAt: stats?.lastActivityAt ?? null,
        quizAttempts: attemptStats?.totalAttempts ?? 0,
        scoredQuizAttempts: attemptStats?.scoredAttempts ?? 0,
        averageQuizPercentage: attemptStats?.averagePercentage === null || attemptStats?.averagePercentage === undefined ? null : Math.round(attemptStats.averagePercentage * 100) / 100,
        passedQuizAttempts: attemptStats?.passedAttempts ?? 0,
        failedQuizAttempts: attemptStats?.failedAttempts ?? 0,
      };
    }),
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getInstructorStudentProgress = async ({
  courseId,
  instructorId,
  studentId,
}) => {
  const course = await requireOwnedCourse(courseId, instructorId);
  if (!mongoose.isValidObjectId(studentId)) {
    throw createError("Invalid student ID.", 400);
  }

  const enrollment = await Enrollment.findOne({
    course: course._id,
    student: studentId,
    status: { $in: ["active", "completed"] },
  })
    .populate("student", "name email")
    .lean();

  if (!enrollment?.student) {
    throw createError("Enrolled student not found.", 404);
  }

  const modules = await Module.find({
    course: course._id,
    isPublished: true,
  })
    .select("_id title order")
    .sort({ order: 1 })
    .lean();
  const moduleIds = modules.map((module) => module._id);
  const lessons = moduleIds.length
    ? await Lesson.find({
        module: { $in: moduleIds },
        isPublished: true,
      })
        .select("_id module title duration order")
        .sort({ module: 1, order: 1 })
        .lean()
    : [];
  const moduleOrder = new Map(
    modules.map((module) => [module._id.toString(), module.order])
  );
  lessons.sort(
    (left, right) =>
      (moduleOrder.get(left.module.toString()) ?? 0) -
        (moduleOrder.get(right.module.toString()) ?? 0) ||
      left.order - right.order
  );
  const lessonIds = lessons.map((lesson) => lesson._id);
  const progress = lessonIds.length
    ? await Progress.find({
        student: enrollment.student._id,
        course: course._id,
        lesson: { $in: lessonIds },
      })
        .select("lesson isCompleted completedAt lastAccessedAt")
        .lean()
    : [];
  const progressByLesson = new Map(
    progress.map((item) => [item.lesson.toString(), item])
  );
  const moduleById = new Map(
    modules.map((module) => [module._id.toString(), module])
  );
  const completedLessons = lessons.filter(
    (lesson) => progressByLesson.get(lesson._id.toString())?.isCompleted
  ).length;

  return {
    course: { courseId: course._id, title: course.title },
    student: {
      id: enrollment.student._id,
      name: enrollment.student.name,
      email: enrollment.student.email,
    },
    enrollment: {
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt,
      completedAt: enrollment.completedAt,
    },
    summary: {
      completedLessons,
      totalLessons: lessons.length,
      completionPercentage: lessons.length
        ? Math.round((completedLessons / lessons.length) * 100)
        : null,
      lastProgressAt: progress.reduce(
        (latest, item) =>
          item.lastAccessedAt &&
          (!latest || item.lastAccessedAt > latest)
            ? item.lastAccessedAt
            : latest,
        null
      ),
    },
    lessons: lessons.map((lesson) => {
      const item = progressByLesson.get(lesson._id.toString());
      const module = moduleById.get(lesson.module.toString());
      return {
        lessonId: lesson._id,
        title: lesson.title,
        duration: lesson.duration,
        order: lesson.order,
        module: module
          ? { id: module._id, title: module.title, order: module.order }
          : null,
        isCompleted: item?.isCompleted ?? false,
        completedAt: item?.completedAt ?? null,
        lastAccessedAt: item?.lastAccessedAt ?? null,
      };
    }),
  };
};

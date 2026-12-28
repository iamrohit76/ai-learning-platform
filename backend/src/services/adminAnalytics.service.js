import mongoose from "mongoose";

import Announcement from "../models/Announcement.js";
import AIQuestionDraft from "../models/AIQuestionDraft.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Progress from "../models/Progress.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Report from "../models/Report.js";
import User from "../models/User.js";

const completedAttemptStatuses = ["evaluated", "expired"];

const startOfUtcDay = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const buildEmptyTrend = (days, startDate) => {
  const trend = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    trend.push({ date: date.toISOString().slice(0, 10), count: 0 });
  }
  return trend;
};

const mergeAggregateTrend = (days, startDate, rows) => {
  const trend = buildEmptyTrend(days, startDate);
  const counts = new Map(rows.map((row) => [row._id, row.count]));
  return trend.map((item) => ({ ...item, count: counts.get(item.date) ?? 0 }));
};

const aggregateDailyTrend = (model, field, startDate, matchExtra = {}) =>
  model.aggregate([
    { $match: { [field]: { $gte: startDate }, ...matchExtra } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: `$${field}`, timezone: "UTC" },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

export const getPlatformAnalytics = async ({ days = 30 } = {}) => {
  const now = new Date();
  const endDate = startOfUtcDay(now);
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
  const activeLearnerSince = new Date(now);
  activeLearnerSince.setUTCDate(activeLearnerSince.getUTCDate() - 6);

  const [
    users,
    courses,
    enrollments,
    quizzes,
    quizAttempts,
    progressCompleted,
    userRoleCounts,
    userStatusCounts,
    courseStatusCounts,
    enrollmentStatusCounts,
    categoryDistributionRows,
    mostEnrolledCourses,
    userTrendRows,
    studentTrendRows,
    courseTrendRows,
    enrollmentTrendRows,
    quizAttemptTrendRows,
    learningActivityTrendRows,
    activeLearnerIds,
    recentRegistrations,
    pendingCourseApprovals,
    recentAnnouncements,
    openReports,
    aiDraftsPending,
  ] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Quiz.countDocuments(),
    QuizAttempt.countDocuments(),
    Progress.countDocuments({ isCompleted: true }),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$accountStatus", count: { $sum: 1 } } }]),
    Course.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Enrollment.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Course.aggregate([
      {
        $group: {
          _id: { $trim: { input: "$category" } },
          count: { $sum: 1 },
          published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Enrollment.aggregate([
      { $match: { status: { $in: ["active", "completed"] } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    aggregateDailyTrend(User, "createdAt", startDate),
    aggregateDailyTrend(User, "createdAt", startDate, { role: "student" }),
    aggregateDailyTrend(Course, "createdAt", startDate),
    aggregateDailyTrend(Enrollment, "enrolledAt", startDate),
    QuizAttempt.aggregate([
      { $match: { submittedAt: { $gte: startDate, $ne: null } } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$submittedAt", timezone: "UTC" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    aggregateDailyTrend(Progress, "lastAccessedAt", startDate),
    Progress.distinct("student", {
      lastAccessedAt: { $gte: activeLearnerSince },
    }),
    User.find()
      .select("name email role accountStatus isEmailVerified profile.avatar createdAt")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Course.find({ status: "pending" })
      .select("title category difficulty thumbnail instructor review.submittedAt createdAt")
      .populate("instructor", "name email")
      .sort({ "review.submittedAt": -1, updatedAt: -1 })
      .limit(6)
      .lean(),
    Announcement.find()
      .select("title status targetAudience course instructor publishedAt createdAt")
      .populate("course", "title")
      .populate("instructor", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Report.countDocuments({ status: { $in: ["open", "under_review"] } }),
    AIQuestionDraft.countDocuments({
      $or: [
        { "adminReview.status": { $in: ["pending_instructor", "pending_admin"] } },
        { "adminReview.status": { $exists: false } },
      ],
    }),
  ]);

  const quizResultCounts = await QuizAttempt.aggregate([
    { $match: { status: { $in: completedAttemptStatuses } } },
    {
      $group: {
        _id: null,
        completedAttempts: { $sum: 1 },
        averagePercentage: { $avg: "$percentage" },
        passedAttempts: { $sum: { $cond: ["$isPassed", 1, 0] } },
        failedAttempts: { $sum: { $cond: [{ $eq: ["$isPassed", false] }, 1, 0] } },
      },
    },
  ]);

  const quizResults = quizResultCounts[0] ?? {
    completedAttempts: 0,
    averagePercentage: null,
    passedAttempts: 0,
    failedAttempts: 0,
  };

  const courseIds = mostEnrolledCourses
    .map((item) => item._id)
    .filter((id) => mongoose.isValidObjectId(id));

  const courseNames = courseIds.length
    ? await Course.find({ _id: { $in: courseIds } })
        .select("_id title category status")
        .lean()
    : [];

  const courseNameMap = new Map(
    courseNames.map((course) => [course._id.toString(), course])
  );

  const countMap = (rows) =>
    Object.fromEntries(rows.map((row) => [row._id ?? "unknown", row.count]));

  const roleCounts = countMap(userRoleCounts);
  const accountStatusCounts = countMap(userStatusCounts);
  const courseStatusCountsMap = countMap(courseStatusCounts);
  const enrollmentStatusCountsMap = countMap(enrollmentStatusCounts);
  const activeEnrollmentCount = enrollmentStatusCountsMap.active ?? 0;
  const completedEnrollmentCount = enrollmentStatusCountsMap.completed ?? 0;

  // Build real recent platform activities from actual DB records
  const [latestEnrollments, latestAttempts, latestCourses] = await Promise.all([
    Enrollment.find()
      .populate("student", "name")
      .populate("course", "title")
      .sort({ enrolledAt: -1 })
      .limit(4)
      .lean(),
    QuizAttempt.find({ submittedAt: { $ne: null } })
      .populate("student", "name")
      .populate("quiz", "title")
      .sort({ submittedAt: -1 })
      .limit(4)
      .lean(),
    Course.find()
      .populate("instructor", "name")
      .sort({ updatedAt: -1 })
      .limit(4)
      .lean(),
  ]);

  const recentActivities = [
    ...recentRegistrations.slice(0, 4).map((u) => ({
      id: `user-${u._id}`,
      type: "registration",
      title: `New ${u.role} registered`,
      detail: u.name,
      timestamp: u.createdAt,
    })),
    ...latestEnrollments.map((e) => ({
      id: `enroll-${e._id}`,
      type: "enrollment",
      title: "Student enrolled in course",
      detail: `${e.student?.name || "Student"} → ${e.course?.title || "Course"}`,
      timestamp: e.enrolledAt || e.createdAt,
    })),
    ...latestAttempts.map((a) => ({
      id: `attempt-${a._id}`,
      type: "assessment",
      title: "Quiz assessment submitted",
      detail: `${a.student?.name || "Student"} completed ${a.quiz?.title || "Quiz"} (${Math.round(a.percentage ?? 0)}%)`,
      timestamp: a.submittedAt || a.createdAt,
    })),
    ...latestCourses.map((c) => ({
      id: `course-${c._id}`,
      type: "course",
      title: `Course ${c.status}`,
      detail: `${c.title} by ${c.instructor?.name || "Instructor"}`,
      timestamp: c.updatedAt || c.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);

  return {
    users: {
      total: users,
      active: accountStatusCounts.active ?? 0,
      inactive: accountStatusCounts.inactive ?? 0,
      suspended: accountStatusCounts.suspended ?? 0,
      students: roleCounts.student ?? 0,
      instructors: roleCounts.instructor ?? 0,
      administrators: roleCounts.admin ?? 0,
      trend: mergeAggregateTrend(days, startDate, userTrendRows),
      studentTrend: mergeAggregateTrend(days, startDate, studentTrendRows),
    },
    courses: {
      total: courses,
      published: courseStatusCountsMap.published ?? 0,
      draft: courseStatusCountsMap.draft ?? 0,
      pending: courseStatusCountsMap.pending ?? 0,
      rejected: courseStatusCountsMap.rejected ?? 0,
      archived: courseStatusCountsMap.archived ?? 0,
      trend: mergeAggregateTrend(days, startDate, courseTrendRows),
      categoryDistribution: categoryDistributionRows.map((row) => ({
        category: row._id || "Uncategorized",
        count: row.count,
        published: row.published,
      })),
      mostEnrolled: mostEnrolledCourses.map((item) => {
        const course = courseNameMap.get(item._id.toString());
        return {
          courseId: item._id,
          title: course?.title ?? "Course",
          category: course?.category ?? "",
          status: course?.status ?? "",
          enrollments: item.count,
        };
      }),
    },
    enrollments: {
      total: enrollments,
      active: enrollmentStatusCountsMap.active ?? 0,
      completed: enrollmentStatusCountsMap.completed ?? 0,
      cancelled: enrollmentStatusCountsMap.cancelled ?? 0,
      trend: mergeAggregateTrend(days, startDate, enrollmentTrendRows),
    },
    progress: {
      completedRecords: progressCompleted,
      activeLearners: activeLearnerIds.length,
      completionRate:
        activeEnrollmentCount + completedEnrollmentCount > 0
          ? Math.round(
              (completedEnrollmentCount /
                (activeEnrollmentCount + completedEnrollmentCount)) *
                100
            )
          : null,
      learningActivityTrend: mergeAggregateTrend(
        days,
        startDate,
        learningActivityTrendRows
      ),
    },
    quizzes: {
      totalQuizzes: quizzes,
      totalAttempts: quizAttempts,
      completedAttempts: quizResults.completedAttempts,
      averagePercentage:
        quizResults.averagePercentage === null
          ? null
          : Math.round(quizResults.averagePercentage * 100) / 100,
      passedAttempts: quizResults.passedAttempts,
      failedAttempts: quizResults.failedAttempts,
      trend: mergeAggregateTrend(days, startDate, quizAttemptTrendRows),
    },
    moderation: {
      openReports,
      aiDraftsPending,
    },
    recentRegistrations,
    pendingCourseApprovals,
    recentAnnouncements,
    recentActivities,
  };
};

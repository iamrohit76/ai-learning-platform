import mongoose from "mongoose";

import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";
import Progress from "../models/Progress.js";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import AIConversation from "../models/AIConversation.js";
import Gamification from "../models/Gamification.js";
import Notification from "../models/Notification.js";
import Report from "../models/Report.js";
import Reward from "../models/Reward.js";
import StudentAchievement from "../models/StudentAchievement.js";
import StudyPlan from "../models/StudyPlan.js";
import StudySession from "../models/StudySession.js";
import StudyTask from "../models/StudyTask.js";

const publicFields =
  "name email role accountStatus isEmailVerified profile createdAt updatedAt";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminUsers = async ({
  page,
  limit,
  search,
  role,
  accountStatus,
  sort,
}) => {
  const filter = {};

  if (role) {
    filter.role = role;
  }

  if (accountStatus) {
    filter.accountStatus = accountStatus;
  }

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: searchRegex }, { email: searchRegex }];
  }

  const skip = (page - 1) * limit;
  const sortDirection = sort.startsWith("-") ? -1 : 1;
  const sortField = sort.replace(/^-/, "");

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(publicFields)
      .sort({ [sortField]: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);

  // Enrich with batched counts (zero N+1 queries)
  let enrollmentMap = new Map();
  let courseMap = new Map();

  if (userIds.length > 0) {
    const [enrollmentCounts, courseCounts] = await Promise.all([
      role === "instructor"
        ? Promise.resolve([])
        : Enrollment.aggregate([
            { $match: { student: { $in: userIds } } },
            {
              $group: {
                _id: "$student",
                total: { $sum: 1 },
                completed: {
                  $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
                },
              },
            },
          ]),
      role === "student"
        ? Promise.resolve([])
        : Course.aggregate([
            { $match: { instructor: { $in: userIds } } },
            {
              $group: {
                _id: "$instructor",
                total: { $sum: 1 },
                published: {
                  $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
                },
                pending: {
                  $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
                },
              },
            },
          ]),
    ]);

    enrollmentMap = new Map(enrollmentCounts.map((row) => [row._id.toString(), row]));
    courseMap = new Map(courseCounts.map((row) => [row._id.toString(), row]));
  }

  const enrichedUsers = users.map((user) => {
    const id = user._id.toString();
    return {
      ...user,
      enrollmentStats: enrollmentMap.get(id)
        ? {
            total: enrollmentMap.get(id).total,
            completed: enrollmentMap.get(id).completed,
          }
        : undefined,
      courseStats: courseMap.get(id)
        ? {
            total: courseMap.get(id).total,
            published: courseMap.get(id).published,
            pending: courseMap.get(id).pending,
          }
        : undefined,
    };
  });

  return {
    users: enrichedUsers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getAdminUserById = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Invalid user ID.", 400);
  }

  const user = await User.findById(userId).select(publicFields).lean();

  if (!user) {
    throw createError("User not found.", 404);
  }

  return user;
};

export const getAdminUserOverview = async (userId) => {
  const user = await getAdminUserById(userId);

  if (user.role === "student") {
    const [enrollments, quizAttempts] = await Promise.all([
      Enrollment.find({ student: user._id })
        .populate("course", "title category difficulty status thumbnail duration")
        .sort({ enrolledAt: -1 })
        .lean(),
      QuizAttempt.find({ student: user._id })
        .populate("quiz", "title totalMarks passingMarks")
        .sort({ createdAt: -1 })
        .limit(20)
        .select("quiz status obtainedMarks totalMarks percentage isPassed startedAt submittedAt")
        .lean(),
    ]);

    const courseIds = enrollments
      .map((e) => e.course?._id)
      .filter(Boolean);

    const modules = courseIds.length
      ? await Module.find({ course: { $in: courseIds }, isPublished: true })
          .select("_id course")
          .lean()
      : [];
    const moduleIds = modules.map((m) => m._id);
    const moduleCourseMap = new Map(modules.map((m) => [m._id.toString(), m.course.toString()]));

    const lessons = moduleIds.length
      ? await Lesson.find({ module: { $in: moduleIds }, isPublished: true })
          .select("_id module")
          .lean()
      : [];
    const courseTotalLessons = new Map();
    for (const lesson of lessons) {
      const cid = moduleCourseMap.get(lesson.module.toString());
      if (cid) courseTotalLessons.set(cid, (courseTotalLessons.get(cid) ?? 0) + 1);
    }

    const progressRecords = courseIds.length
      ? await Progress.find({ student: user._id, course: { $in: courseIds } })
          .select("course lesson isCompleted lastAccessedAt")
          .lean()
      : [];
    const progressByCourse = new Map();
    for (const p of progressRecords) {
      const cid = p.course.toString();
      const entry = progressByCourse.get(cid) || { completed: new Set(), lastAccessedAt: null };
      if (p.isCompleted) entry.completed.add(p.lesson.toString());
      if (p.lastAccessedAt && (!entry.lastAccessedAt || p.lastAccessedAt > entry.lastAccessedAt)) {
        entry.lastAccessedAt = p.lastAccessedAt;
      }
      progressByCourse.set(cid, entry);
    }

    const evaluatedAttempts = quizAttempts.filter((a) =>
      ["evaluated", "expired"].includes(a.status)
    );
    const avgScore = evaluatedAttempts.length
      ? Math.round(
          (evaluatedAttempts.reduce((sum, a) => sum + (a.percentage ?? 0), 0) /
            evaluatedAttempts.length) *
            10
        ) / 10
      : null;

    return {
      user,
      enrollments: enrollments.map((e) => {
        const cid = e.course?._id?.toString() || "";
        const totalLessons = courseTotalLessons.get(cid) ?? 0;
        const entry = progressByCourse.get(cid);
        const completedLessons = entry?.completed.size ?? 0;
        return {
          ...e,
          progress: {
            completedLessons,
            totalLessons,
            percentage:
              totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
            lastAccessedAt: entry?.lastAccessedAt ?? null,
          },
        };
      }),
      assessmentSummary: {
        totalAttempts: quizAttempts.length,
        completedAttempts: evaluatedAttempts.length,
        passedAttempts: evaluatedAttempts.filter((a) => a.isPassed).length,
        averagePercentage: avgScore,
      },
      recentAttempts: quizAttempts,
    };
  }

  if (user.role === "instructor") {
    const courses = await Course.find({ instructor: user._id })
      .sort({ createdAt: -1 })
      .lean();
    const courseIds = courses.map((c) => c._id);

    const [enrollAgg, quizAgg, moduleAgg] = courseIds.length
      ? await Promise.all([
          Enrollment.aggregate([
            { $match: { course: { $in: courseIds } } },
            { $group: { _id: "$course", count: { $sum: 1 } } },
          ]),
          Quiz.aggregate([
            { $match: { instructor: user._id } },
            { $group: { _id: "$course", count: { $sum: 1 } } },
          ]),
          Module.aggregate([
            { $match: { course: { $in: courseIds } } },
            { $group: { _id: "$course", count: { $sum: 1 } } },
          ]),
        ])
      : [[], [], []];

    const enrollMap = new Map(enrollAgg.map((r) => [r._id.toString(), r.count]));
    const quizMap = new Map(
      quizAgg.filter((r) => r._id).map((r) => [r._id.toString(), r.count])
    );
    const moduleMap = new Map(moduleAgg.map((r) => [r._id.toString(), r.count]));
    const totalQuizzes = await Quiz.countDocuments({ instructor: user._id });

    return {
      user,
      courses: courses.map((c) => ({
        ...c,
        enrollmentCount: enrollMap.get(c._id.toString()) ?? 0,
        quizCount: quizMap.get(c._id.toString()) ?? 0,
        moduleCount: moduleMap.get(c._id.toString()) ?? 0,
      })),
      courseSummary: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === "published").length,
        pendingCourses: courses.filter((c) => c.status === "pending").length,
        draftCourses: courses.filter((c) => c.status === "draft").length,
        rejectedCourses: courses.filter((c) => c.status === "rejected").length,
        totalEnrollments: [...enrollMap.values()].reduce((s, n) => s + n, 0),
        totalQuizzes,
      },
    };
  }

  return { user };
};

export const updateAdminUserRole = async (userId, adminId, role) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Invalid user ID.", 400);
  }

  const user = await User.findById(userId);

  if (!user) {
    throw createError("User not found.", 404);
  }

  if (userId === adminId && role !== "admin") {
    throw createError(
      "You cannot remove your own administrator role.",
      403
    );
  }

  user.role = role;
  await user.save();

  return User.findById(user._id).select(publicFields).lean();
};

export const updateAdminUserStatus = async (
  userId,
  adminId,
  accountStatus
) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Invalid user ID.", 400);
  }

  const user = await User.findById(userId);

  if (!user) {
    throw createError("User not found.", 404);
  }

  if (userId === adminId && accountStatus !== "active") {
    throw createError(
      "You cannot deactivate or suspend your own account.",
      403
    );
  }

  user.accountStatus = accountStatus;

  if (accountStatus !== "active") {
    user.refreshTokenHash = null;
  }

  await user.save();

  return User.findById(user._id).select(publicFields).lean();
};

export const deleteAdminStudent = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Invalid user ID.", 400);
  }

  const user = await User.findById(userId).select("role");
  if (!user) throw createError("Student not found.", 404);
  if (user.role !== "student") {
    throw createError("Only student accounts can be deleted here.", 403);
  }

  await Promise.all([
    Enrollment.deleteMany({ student: user._id }),
    Progress.deleteMany({ student: user._id }),
    QuizAttempt.deleteMany({ student: user._id }),
    AIConversation.deleteMany({ student: user._id }),
    Gamification.deleteMany({ student: user._id }),
    Notification.deleteMany({ $or: [{ recipient: user._id }, { sender: user._id }] }),
    Report.deleteMany({ $or: [{ reportedBy: user._id }, { targetType: "user", targetId: user._id }] }),
    Reward.deleteMany({ student: user._id }),
    StudentAchievement.deleteMany({ student: user._id }),
    StudyPlan.deleteMany({ student: user._id }),
    StudySession.deleteMany({ student: user._id }),
    StudyTask.deleteMany({ student: user._id }),
  ]);
  await User.deleteOne({ _id: user._id, role: "student" });
};


import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";
import Progress from "../models/Progress.js";
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";
import Gamification from "../models/Gamification.js";

import {
  awardReward,
  updateLearningStreak,
} from "./gamification.service.js";

import {
  checkAndUnlockAchievements,
} from "./achievement.service.js";

// COMMON ERROR HELPER
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateObjectId = (id, fieldName) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError(`Invalid ${fieldName}.`, 400);
  }
};

const syncEnrollmentCompletion = async (studentId, courseId, isCompleted) => {
  const expectedStatus = isCompleted ? "active" : "completed";
  const nextStatus = isCompleted ? "completed" : "active";

  await Enrollment.updateOne(
    { student: studentId, course: courseId, status: expectedStatus },
    {
      $set: {
        status: nextStatus,
        completedAt: isCompleted ? new Date() : null,
      },
    }
  );
};

export const recordLessonAccess = async ({
  studentId,
  courseId,
  moduleId,
  lessonId,
}) => {
  const filter = { student: studentId, lesson: lessonId };
  const access = {
    course: courseId,
    module: moduleId,
    lastAccessedAt: new Date(),
  };

  try {
    await Progress.findOneAndUpdate(
      filter,
      {
        $set: access,
        $setOnInsert: { isCompleted: false, completedAt: null },
      },
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    await Progress.updateOne(filter, { $set: access });
  }
};

export const recordLessonWatchTime = async ({ studentId, lessonId, seconds }) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(lessonId, "lesson ID");
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > 30) {
    throw createError("Watch-time updates must contain between 1 and 30 seconds.", 400);
  }

  const lesson = await Lesson.findById(lessonId);
  if (!lesson || !lesson.isPublished) {
    throw createError("Published lesson not found.", 404);
  }
  const module = await Module.findById(lesson.module);
  if (!module || !module.isPublished) {
    throw createError("Published module not found.", 404);
  }
  const course = await Course.findOne({ _id: module.course, status: "published" });
  if (!course) throw createError("Published course not found.", 404);

  const enrollment = await Enrollment.exists({
    student: studentId,
    course: course._id,
    status: { $in: ["active", "completed"] },
  });
  if (!enrollment) throw createError("You are not enrolled in this course.", 403);

  const filter = { student: studentId, lesson: lessonId };
  const update = {
    $set: { course: course._id, module: module._id, lastAccessedAt: new Date() },
    $inc: { watchedSeconds: seconds },
    $setOnInsert: { isCompleted: false, completedAt: null },
  };
  try {
    return await Progress.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await Progress.updateOne(filter, update);
    return Progress.findOne(filter);
  }
};

// CHECK AND REWARD COURSE COMPLETION
const checkCourseCompletion = async (studentId, courseId, courseTitle) => {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] },
  }).select("_id");

  if (!enrollment) {
    return false;
  }

  const modules = await Module.find({
    course: courseId,
    isPublished: true,
  }).select("_id");

  const moduleIds = modules.map((module) => module._id);

  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    isPublished: true,
  }).select("_id");

  const totalLessons = lessons.length;

  if (totalLessons === 0) {
    await syncEnrollmentCompletion(studentId, courseId, false);
    return false;
  }

  const lessonIds = lessons.map((lesson) => lesson._id);

  const completedLessons = await Progress.countDocuments({
    student: studentId,
    course: courseId,
    lesson: { $in: lessonIds },
    isCompleted: true,
  });

  if (completedLessons !== totalLessons) {
    await syncEnrollmentCompletion(studentId, courseId, false);
    return false;
  }

  await syncEnrollmentCompletion(studentId, courseId, true);

  // Unique event key prevents duplicate course rewards.
  await awardReward({
    studentId,
    eventKey: `course-completed:${courseId}`,
    sourceType: "bonus",
    sourceId: courseId,
    courseId,
    xp: 100,
    points: 100,
    description: `Completed course: ${courseTitle}`,
  });

  await checkAndUnlockAchievements(studentId);

  return true;
};

// MARK LESSON AS COMPLETED
export const markLessonCompleted = async (studentId, lessonId) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(lessonId, "lesson ID");

  const lesson = await Lesson.findById(lessonId);

  if (!lesson || !lesson.isPublished) {
    throw createError("Published lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module || !module.isPublished) {
    throw createError("Published module not found.", 404);
  }

  const course = await Course.findOne({
    _id: module.course,
    status: "published",
  });

  if (!course) {
    throw createError("Published course not found.", 404);
  }

  const enrollment = await Enrollment.exists({
    student: studentId,
    course: course._id,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw createError("You are not enrolled in this course.", 403);
  }

  const now = new Date();

  let progress = await Progress.findOne({
    student: studentId,
    lesson: lessonId,
  });

  if (!progress) {
    try {
      progress = await Progress.create({
        student: studentId,
        course: course._id,
        module: module._id,
        lesson: lessonId,
        isCompleted: true,
        completedAt: now,
        lastAccessedAt: now,
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      // Handle concurrent lesson completion requests.
      progress = await Progress.findOne({
        student: studentId,
        lesson: lessonId,
      });

      if (!progress) {
        throw error;
      }
    }
  }

  if (!progress.isCompleted) {
    progress.isCompleted = true;
    progress.completedAt = now;
  }

  progress.course = course._id;
  progress.module = module._id;
  progress.lastAccessedAt = now;

  await progress.save();

  // Award lesson completion reward.
  await awardReward({
    studentId,
    eventKey: `lesson:${lessonId}`,
    sourceType: "lesson",
    sourceId: lessonId,
    courseId: course._id,
    xp: 10,
    points: 10,
    description: `Completed lesson: ${lesson.title}`,
  });

  // Update learning streak.
  await updateLearningStreak(studentId);

  // Check course completion and award bonus.
  const isCourseCompleted = await checkCourseCompletion(
    studentId,
    course._id,
    course.title
  );

  // Check achievements.
  await checkAndUnlockAchievements(studentId);

  return {
    progress,
    isCourseCompleted,
  };
};

// GET STUDENT COURSE PROGRESS
export const getCourseProgress = async (studentId, courseId) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(courseId, "course ID");

  const course = await Course.findOne({
    _id: courseId,
    status: "published",
  });

  if (!course) {
    throw createError("Published course not found.", 404);
  }

  const modules = await Module.find({
    course: courseId,
    isPublished: true,
  }).select("_id");

  const moduleIds = modules.map((module) => module._id);

  const lessons = await Lesson.find({
    module: { $in: moduleIds },
    isPublished: true,
  }).select("_id");

  const totalLessons = lessons.length;

  const completedProgress = await Progress.find({
    student: studentId,
    course: courseId,
    isCompleted: true,
  }).select("lesson");

  const completedLessonIds = new Set(
    completedProgress.map((item) => item.lesson.toString())
  );

  const completedLessons = lessons.filter((lesson) =>
    completedLessonIds.has(lesson._id.toString())
  ).length;

  const percentage =
    totalLessons === 0
      ? 0
      : Math.round((completedLessons / totalLessons) * 100);
  const isCompleted = totalLessons > 0 && completedLessons === totalLessons;

  await syncEnrollmentCompletion(studentId, courseId, isCompleted);

  return {
    courseId,
    totalLessons,
    completedLessons,
    remainingLessons: totalLessons - completedLessons,
    percentage,
    isCompleted,
  };
};

// GET ALL LESSON PROGRESS FOR A COURSE
export const getStudentLessonProgress = async (studentId, courseId) => {
  validateObjectId(studentId, "student ID");
  validateObjectId(courseId, "course ID");

  const course = await Course.findOne({ _id: courseId, status: "published" });
  if (!course) {
    throw createError("Published course not found.", 404);
  }

  const modules = await Module.find({
    course: courseId,
    isPublished: true,
  }).select("_id");
  const moduleIds = modules.map((module) => module._id);
  const lessons = moduleIds.length
    ? await Lesson.find({
        module: { $in: moduleIds },
        isPublished: true,
      }).select("_id")
    : [];
  const lessonIds = lessons.map((lesson) => lesson._id);

  if (!lessonIds.length) {
    return [];
  }

  return Progress.find({
    student: studentId,
    course: courseId,
    lesson: { $in: lessonIds },
  })
    .populate("lesson", "title duration order")
    .populate("module", "title order")
    .sort({ lastAccessedAt: -1, createdAt: -1 });
};

const buildDailyCounts = (startDate, days, rows) => {
  const countByDate = new Map(rows.map((row) => [row._id, row.count]));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: countByDate.get(key) ?? 0 };
  });
};

export const getStudentProgressDashboard = async (studentId) => {
  validateObjectId(studentId, "student ID");

  const enrollments = await Enrollment.find({
    student: studentId,
    status: { $in: ["active", "completed"] },
  })
    .select("+certificate")
    .populate({
      path: "course",
      match: { status: "published" },
      select: "title description shortDescription thumbnail difficulty category status instructor",
      populate: { path: "instructor", select: "name" },
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const validEnrollments = enrollments.filter((enrollment) => enrollment.course);
  const courseIds = validEnrollments.map((enrollment) => enrollment.course._id);
  const modules = courseIds.length
    ? await Module.find({ course: { $in: courseIds }, isPublished: true })
        .select("_id course")
        .lean()
    : [];
  const moduleIds = modules.map((module) => module._id);
  const lessons = moduleIds.length
    ? await Lesson.find({ module: { $in: moduleIds }, isPublished: true })
        .select("_id module")
        .lean()
    : [];
  const lessonIds = lessons.map((lesson) => lesson._id);
  const moduleCourseMap = new Map(
    modules.map((module) => [module._id.toString(), module.course.toString()])
  );
  const lessonCountByCourse = new Map(
    courseIds.map((courseId) => [courseId.toString(), 0])
  );
  const lessonsByModule = new Map();
  const modulesByCourse = new Map();
  for (const item of modules) {
    const key = item.course.toString();
    if (!modulesByCourse.has(key)) modulesByCourse.set(key, []);
    modulesByCourse.get(key).push(item._id.toString());
  }

  for (const lesson of lessons) {
    const moduleKey = lesson.module.toString();
    if (!lessonsByModule.has(moduleKey)) lessonsByModule.set(moduleKey, []);
    lessonsByModule.get(moduleKey).push(lesson._id.toString());
    const courseKey = moduleCourseMap.get(lesson.module.toString());
    if (courseKey) {
      lessonCountByCourse.set(
        courseKey,
        (lessonCountByCourse.get(courseKey) ?? 0) + 1
      );
    }
  }

  const now = new Date();
  const activityStart = new Date(now);
  activityStart.setUTCDate(activityStart.getUTCDate() - 6);
  const completionStart = new Date(now);
  completionStart.setUTCDate(completionStart.getUTCDate() - 13);
  const progressMatch = {
    student: new mongoose.Types.ObjectId(studentId),
    course: { $in: courseIds },
    lesson: { $in: lessonIds },
  };

  const [courseProgressRows, weeklyRows, completionRows, gamification] =
    await Promise.all([
      lessonIds.length
        ? Progress.aggregate([
            { $match: progressMatch },
            { $sort: { lastAccessedAt: -1, _id: -1 } },
            {
              $group: {
                _id: "$course",
                completedIds: { $addToSet: { $cond: ["$isCompleted", "$lesson", null] } },
                completedLessons: {
                  $sum: { $cond: ["$isCompleted", 1, 0] },
                },
                lastAccessedAt: { $first: "$lastAccessedAt" },
                lastProgressId: { $first: "$_id" },
              },
            },
          ])
        : [],
      lessonIds.length
        ? Progress.aggregate([
            {
              $match: {
                ...progressMatch,
                lastAccessedAt: { $gte: activityStart },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    date: "$lastAccessedAt",
                    timezone: "UTC",
                  },
                },
                count: { $sum: 1 },
              },
            },
          ])
        : [],
      lessonIds.length
        ? Progress.aggregate([
            {
              $match: {
                ...progressMatch,
                isCompleted: true,
                completedAt: { $gte: completionStart },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%Y-%m-%d",
                    date: "$completedAt",
                    timezone: "UTC",
                  },
                },
                count: { $sum: 1 },
              },
            },
          ])
        : [],
      Gamification.findOne({ student: studentId })
        .select("currentStreak")
        .lean(),
    ]);

  const courseProgressMap = new Map(
    courseProgressRows.map((row) => [row._id.toString(), row])
  );
  const enrollmentUpdates = [];
  const courses = validEnrollments.map((enrollment) => {
    const courseId = enrollment.course._id.toString();
    const totalLessons = lessonCountByCourse.get(courseId) ?? 0;
    const courseProgress = courseProgressMap.get(courseId);
    const completedIds = new Set((courseProgress?.completedIds ?? []).filter(Boolean).map(String));
    const courseModules = (modulesByCourse.get(courseId) ?? []).filter(id => lessonsByModule.has(id));
    const completedModules = courseModules.filter(id =>
      lessonsByModule.get(id).every(lessonId => completedIds.has(lessonId))
    ).length;
    const completedLessons = Math.min(
      totalLessons,
      courseProgress?.completedLessons ?? 0
    );
    const isCompleted =
      totalLessons > 0 && completedLessons === totalLessons;
    const nextStatus = isCompleted ? "completed" : "active";

    if (enrollment.status !== nextStatus) {
      const completedAt = isCompleted ? now : null;
      enrollmentUpdates.push({
        updateOne: {
          filter: { _id: enrollment._id, status: enrollment.status },
          update: { $set: { status: nextStatus, completedAt } },
        },
      });
      enrollment.status = nextStatus;
      enrollment.completedAt = completedAt;
    }

    const percentage = totalLessons
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

    return {
      enrollment,
      progress: {
        courseId: enrollment.course._id,
        totalModules: courseModules.length,
        completedModules,
        totalLessons,
        completedLessons,
        remainingLessons: totalLessons - completedLessons,
        percentage,
        isCompleted,
      },
      lastProgressId: courseProgress?.lastProgressId ?? null,
      lastAccessedAt: courseProgress?.lastAccessedAt ?? null,
    };
  });

  if (enrollmentUpdates.length) {
    await Enrollment.bulkWrite(enrollmentUpdates, { ordered: false });
  }

  const latestProgressIds = courses
    .map((item) => item.lastProgressId)
    .filter(Boolean);
  const latestProgress = latestProgressIds.length
    ? await Progress.find({ _id: { $in: latestProgressIds } })
        .populate("lesson", "title duration order")
        .populate("module", "title order")
        .lean()
    : [];
  const latestProgressMap = new Map(
    latestProgress.map((item) => [item.course.toString(), item])
  );

  const recentProgress = lessonIds.length
    ? await Progress.find({
        ...progressMatch,
        lastAccessedAt: { $ne: null },
      })
        .sort({ lastAccessedAt: -1, _id: -1 })
        .limit(10)
        .populate("course", "title")
        .populate("module", "title order")
        .populate("lesson", "title duration order")
        .lean()
    : [];

  const courseSummaries = courses.map((item) => {
    const last = latestProgressMap.get(item.enrollment.course._id.toString());
    return {
      enrollment: item.enrollment,
      progress: item.progress,
      lastAccessedAt: item.lastAccessedAt,
      lastAccessedLesson: last?.lesson
        ? {
            _id: last.lesson._id,
            title: last.lesson.title,
            duration: last.lesson.duration,
            module: last.module
              ? { _id: last.module._id, title: last.module.title }
              : null,
          }
        : null,
    };
  });

  const totalLessons = courseSummaries.reduce(
    (sum, item) => sum + item.progress.totalLessons,
    0
  );
  const completedLessons = courseSummaries.reduce(
    (sum, item) => sum + item.progress.completedLessons,
    0
  );
  const recentActivity = recentProgress
    .flatMap((item) => {
      const base = {
        progressId: item._id,
        courseId: item.course?._id ?? item.course,
        courseTitle: item.course?.title ?? "Course",
        lessonTitle: item.lesson?.title ?? "Lesson",
        moduleTitle: item.module?.title ?? "Module",
      };
      const entries = [];
      if (item.isCompleted && item.completedAt) {
        entries.push({
          ...base,
          id: `completed-${item._id}`,
          type: "lesson_completed",
          timestamp: item.completedAt,
        });
      }
      if (
        item.lastAccessedAt &&
        (!item.completedAt ||
          item.lastAccessedAt.getTime() > item.completedAt.getTime())
      ) {
        entries.push({
          ...base,
          id: `accessed-${item._id}`,
          type: "lesson_accessed",
          timestamp: item.lastAccessedAt,
        });
      }
      return entries;
    })
    .sort(
      (left, right) =>
        new Date(right.timestamp).getTime() -
        new Date(left.timestamp).getTime()
    )
    .slice(0, 10);

  const weeklyStart = new Date(now);
  weeklyStart.setUTCHours(0, 0, 0, 0);
  weeklyStart.setUTCDate(weeklyStart.getUTCDate() - 6);
  const completionTrendStart = new Date(now);
  completionTrendStart.setUTCHours(0, 0, 0, 0);
  completionTrendStart.setUTCDate(completionTrendStart.getUTCDate() - 13);

  return {
    summary: {
      enrolledCourses: courseSummaries.length,
      completedCourses: courseSummaries.filter(
        (item) => item.enrollment.status === "completed"
      ).length,
      inProgressCourses: courseSummaries.filter(
        (item) => item.enrollment.status === "active"
      ).length,
      completedLessons,
      totalLessons,
      overallProgress: totalLessons
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0,
      currentStreak: gamification?.currentStreak ?? 0,
    },
    courses: courseSummaries.map(({ lastProgressId, ...item }) => item),
    weeklyActivity: buildDailyCounts(weeklyStart, 7, weeklyRows),
    completedLessonsTrend: buildDailyCounts(
      completionTrendStart,
      14,
      completionRows
    ),
    recentActivity,
  };
};

export const getStudentLearningHistory = async ({
  studentId,
  page,
  limit,
}) => {
  validateObjectId(studentId, "student ID");

  const filter = { student: studentId };
  const [total, items] = await Promise.all([
    Progress.countDocuments(filter),
    Progress.find(filter)
      .populate("course", "title status")
      .populate("module", "title order")
      .populate("lesson", "title duration order")
      .sort({ lastAccessedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

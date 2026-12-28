import Course from "../models/Course.js";
import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";
import Module from "../models/Module.js";
import Lesson from "../models/Lesson.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getContentScope = async (user) => {
  if (user.role === "admin") return { moduleFilter: {}, courseFilter: {} };
  if (user.role === "instructor") {
    const courseIds = await Course.find({ instructor: user.id }).distinct("_id");
    return { moduleFilter: { course: { $in: courseIds } }, courseFilter: { _id: { $in: courseIds } } };
  }
  if (user.role === "student") {
    const enrolledCourseIds = await Enrollment.find({ student: user.id, status: { $in: ["active", "completed"] } }).distinct("course");
    const courseIds = enrolledCourseIds.length
      ? await Course.find({ _id: { $in: enrolledCourseIds }, status: "published" }).distinct("_id")
      : [];
    return { moduleFilter: { course: { $in: courseIds }, isPublished: true }, courseFilter: { _id: { $in: courseIds } } };
  }
  throw createError("You are not authorized to search course content.", 403);
};

const parseContentQuery = (query) => {
  const text = typeof query.q === "string" ? query.q.trim() : "";
  if (text.length < 2 || text.length > 100) throw createError("Search query must contain 2 to 100 characters.", 400);
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw createError("Page must be positive and limit must be between 1 and 50.", 400);
  }
  return { text, page, limit, regex: new RegExp(escapeRegex(text), "i") };
};

const contentSearchResponse = (results, total, page, limit) => ({
  results,
  pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  filters: { categories: [] },
});

export const searchModules = async ({ query, user }) => {
  const { text, page, limit, regex } = parseContentQuery(query);
  const { moduleFilter } = await getContentScope(user);
  const filter = { ...moduleFilter, $or: [{ title: regex }, { description: regex }] };
  const [modules, total] = await Promise.all([
    Module.find(filter).select("title description order course createdAt").populate("course", "title").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Module.countDocuments(filter),
  ]);
  return contentSearchResponse(modules.map((item) => ({ ...item, type: "module" })), total, page, limit);
};

export const searchLessons = async ({ query, user }) => {
  const { page, limit, regex } = parseContentQuery(query);
  const { moduleFilter } = await getContentScope(user);
  const moduleIds = await Module.find(moduleFilter).distinct("_id");
  const filter = { module: { $in: moduleIds }, $or: [{ title: regex }, { description: regex }] };
  if (user.role === "student") filter.isPublished = true;
  const [lessons, total] = moduleIds.length ? await Promise.all([
    Lesson.find(filter).select("title description duration order module createdAt")
      .populate({ path: "module", select: "title course", populate: { path: "course", select: "title" } })
      .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Lesson.countDocuments(filter),
  ]) : [[], 0];
  const results = lessons.map((item) => ({
    _id: item._id,
    title: item.title,
    description: item.description,
    duration: item.duration,
    order: item.order,
    createdAt: item.createdAt,
    module: item.module ? { _id: item.module._id, title: item.module.title } : null,
    course: item.module?.course || null,
    type: "lesson",
  }));
  return contentSearchResponse(results, total, page, limit);
};

export const searchCourses = async ({ query, user }) => {
  const text = typeof query.q === "string" ? query.q.trim() : "";
  if (text.length === 1 || text.length > 100) {
    throw createError("Search query must contain 2 to 100 characters, or be empty to browse.", 400);
  }

  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw createError("Page must be positive and limit must be between 1 and 50.", 400);
  }

  const filter = {};
  if (user.role === "student") {
    filter.status = "published";
    if (query.status !== undefined) throw createError("Course status filtering is unavailable for students.", 403);
  } else if (user.role === "instructor") {
    filter.instructor = user.id;
    if (query.status !== undefined) filter.status = query.status;
  } else if (user.role === "admin") {
    if (query.status !== undefined) filter.status = query.status;
  } else {
    throw createError("You are not authorized to search courses.", 403);
  }
  const visibilityFilter = { ...filter };

  if (query.status !== undefined && !["draft", "published", "archived"].includes(query.status)) {
    throw createError("Invalid course status.", 400);
  }
  if (query.category !== undefined) {
    if (typeof query.category !== "string" || !query.category.trim() || query.category.trim().length > 100) {
      throw createError("Category filter must contain 1 to 100 characters.", 400);
    }
    filter.category = query.category.trim();
  }
  if (query.difficulty !== undefined) {
    if (!["beginner", "intermediate", "advanced"].includes(query.difficulty)) {
      throw createError("Invalid course difficulty.", 400);
    }
    filter.difficulty = query.difficulty;
  }

  if (text) {
    const regex = new RegExp(escapeRegex(text), "i");
    const matchingInstructors = await User.find({ role: "instructor", name: regex }).distinct("_id");
    filter.$or = [
      { title: regex },
      { description: regex },
      { category: regex },
      { instructor: { $in: matchingInstructors } },
    ];
  }

  const sortOptions = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    title: { title: 1, _id: 1 },
  };
  const sort = query.sort ?? "newest";
  if (!Object.hasOwn(sortOptions, sort) && sort !== "popular") {
    throw createError("Invalid course sort order.", 400);
  }

  const [total, categories] = await Promise.all([
    Course.countDocuments(filter),
    Course.distinct("category", visibilityFilter),
  ]);

  let courses;
  if (sort === "popular") {
    courses = await Course.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: Enrollment.collection.name,
          let: { courseId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$course", "$$courseId"] },
                    { $in: ["$status", ["active", "completed"]] },
                  ],
                },
              },
            },
            { $count: "count" },
          ],
          as: "enrollmentStats",
        },
      },
      {
        $addFields: {
          enrollmentCount: {
            $ifNull: [{ $arrayElemAt: ["$enrollmentStats.count", 0] }, 0],
          },
        },
      },
      {
        $project: {
          title: 1,
          description: 1,
          thumbnail: 1,
          learningObjectives: 1,
          prerequisites: 1,
          category: 1,
          difficulty: 1,
          duration: 1,
          status: 1,
          createdAt: 1,
          instructor: 1,
          enrollmentCount: 1,
        },
      },
      { $sort: { enrollmentCount: -1, createdAt: -1, _id: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ]);
  } else {
    courses = await Course.find(filter)
      .select("title description thumbnail learningObjectives prerequisites category difficulty duration status createdAt instructor")
      .populate("instructor", "name profile.avatar profile.bio")
      .sort(sortOptions[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
  }

  if (sort === "popular" && courses.length) {
    const instructorIds = [...new Set(courses.map((course) => course.instructor?.toString()).filter(Boolean))];
    const instructors = await User.find({ _id: { $in: instructorIds } })
      .select("name profile.avatar profile.bio")
      .lean();
    const instructorMap = new Map(instructors.map((instructor) => [instructor._id.toString(), instructor]));
    courses = courses.map((course) => ({
      ...course,
      instructor: instructorMap.get(course.instructor?.toString()) || null,
    }));
  }

  const courseIds = courses.map((course) => course._id);
  const publishedOnly = user.role === "student" ? { isPublished: true } : {};
  const modules = courseIds.length
    ? await Module.find({ course: { $in: courseIds }, ...publishedOnly })
      .select("_id course")
      .lean()
    : [];
  const moduleCourseMap = new Map();
  const moduleCounts = new Map();
  for (const module of modules) {
    const courseId = module.course.toString();
    moduleCourseMap.set(module._id.toString(), courseId);
    moduleCounts.set(courseId, (moduleCounts.get(courseId) || 0) + 1);
  }

  const lessonCounts = new Map();
  if (modules.length) {
    const lessonCountsByModule = await Lesson.aggregate([
      { $match: { module: { $in: modules.map((module) => module._id) }, ...publishedOnly } },
      { $group: { _id: "$module", total: { $sum: 1 } } },
    ]);
    for (const row of lessonCountsByModule) {
      const courseId = moduleCourseMap.get(row._id.toString());
      if (courseId) lessonCounts.set(courseId, (lessonCounts.get(courseId) || 0) + row.total);
    }
  }

  const enrollmentCounts = new Map();
  if (courseIds.length) {
    const enrollmentStats = await Enrollment.aggregate([
      { $match: { course: { $in: courseIds }, status: { $in: ["active", "completed"] } } },
      {
        $group: {
          _id: "$course",
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
        },
      },
    ]);
    for (const row of enrollmentStats) enrollmentCounts.set(row._id.toString(), row);
  }

  return {
    results: courses.map((course) => {
      const courseId = course._id.toString();
      const enrollments = enrollmentCounts.get(courseId);
      return {
        ...course,
        ...(sort === "popular" ? { popularity: course.enrollmentCount } : {}),
        stats: {
          modules: moduleCounts.get(courseId) || 0,
          lessons: lessonCounts.get(courseId) || 0,
          enrollments: enrollments?.total || 0,
          activeEnrollments: enrollments?.active || 0,
          completedEnrollments: enrollments?.completed || 0,
        },
        type: "course",
      };
    }),
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    filters: { categories: categories.sort((a, b) => a.localeCompare(b)) },
  };
};

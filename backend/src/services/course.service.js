
import mongoose from "mongoose";
import Course from "../models/Course.js";
import AIConversation from "../models/AIConversation.js";
import Announcement from "../models/Announcement.js";
import Enrollment from "../models/Enrollment.js";
import Lesson from "../models/Lesson.js";
import LearningMaterial from "../models/LearningMaterial.js";
import Module from "../models/Module.js";
import Notification from "../models/Notification.js";
import Progress from "../models/Progress.js";
import Quiz from "../models/Quiz.js";
import { createNotification } from "./notification.service.js";
import {
  deleteCloudinaryImage,
  uploadImageBufferToCloudinary,
} from "./cloudinaryImage.service.js";

// CREATE A NEW COURSE
export const createCourse = async (courseData, instructorId) => {
  const course = await Course.create({
    ...courseData,
    instructor: instructorId,
  });

  return course;
};

export const uploadCourseThumbnail = async (courseId, file, user) => {
  if (!mongoose.isValidObjectId(courseId)) {
    const error = new Error("Invalid course ID.");
    error.statusCode = 400;
    throw error;
  }
  if (!file) {
    const error = new Error("Please upload an image.");
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findById(courseId).select("+thumbnailPublicId");
  if (!course) {
    const error = new Error("Course not found.");
    error.statusCode = 404;
    throw error;
  }

  const isOwner = course.instructor.toString() === String(user.id ?? user._id);
  if (user.role !== "admin" && (!isOwner || user.role !== "instructor")) {
    const error = new Error("You are not authorized to update this course thumbnail.");
    error.statusCode = 403;
    throw error;
  }

  const uploaded = await uploadImageBufferToCloudinary(
    file,
    "learnai/course-thumbnails"
  );
  const previousPublicId = course.thumbnailPublicId;
  course.thumbnail = uploaded.secure_url;
  course.thumbnailPublicId = uploaded.public_id;

  try {
    await course.save();
  } catch (error) {
    await deleteCloudinaryImage(uploaded.public_id);
    throw error;
  }

  if (previousPublicId && previousPublicId !== uploaded.public_id) {
    await deleteCloudinaryImage(previousPublicId);
  }

  return Course.findById(course._id).populate("instructor", "name profile.avatar").lean();
};

// GET ALL COURSES WITH ROLE-BASED FILTERING
export const getCourses = async (query, user) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;
  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    title_asc: { title: 1, createdAt: -1 },
    title_desc: { title: -1, createdAt: -1 },
  };
  if (query.sort && !Object.hasOwn(sortOptions, query.sort)) {
    const error = new Error("Invalid course sort option.");
    error.statusCode = 400;
    throw error;
  }

  const filter = {};

  if (user.role === "student") {
    filter.status = "published";
  } else if (user.role === "instructor") {
    filter.instructor = user.id;

    if (query.status) {
      filter.status = query.status;
    }
  } else if (user.role === "admin") {
    if (query.status) {
      filter.status = query.status;
    }
  } else {
    const error = new Error("You are not authorized to view courses.");
    error.statusCode = 403;
    throw error;
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }

  if (user.role === "admin" || user.role === "instructor") {
    if (query.search !== undefined) {
      if (typeof query.search !== "string" || query.search.trim().length > 100) {
        const error = new Error("Course search must not exceed 100 characters.");
        error.statusCode = 400;
        throw error;
      }
      const search = query.search.trim();
      if (search) filter.title = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    }
  }

  if (user.role === "admin" && query.instructor !== undefined) {
    if (!mongoose.isValidObjectId(query.instructor)) {
      const error = new Error("Invalid instructor ID.");
      error.statusCode = 400;
      throw error;
    }
    filter.instructor = query.instructor;
  }

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .populate("instructor", "name email")
      .populate("review.reviewedBy", "name email")
      .sort(sortOptions[query.sort || "newest"])
      .skip(skip)
      .limit(limit)
      .lean(),

    Course.countDocuments(filter),
  ]);

  let enrichedCourses = courses;

  if (user.role === "admin" && courses.length > 0) {
    const courseIds = courses.map((c) => c._id);
    const [modules, enrollments] = await Promise.all([
      Module.find({ course: { $in: courseIds } }).select("_id course").lean(),
      Enrollment.aggregate([
        { $match: { course: { $in: courseIds } } },
        {
          $group: {
            _id: "$course",
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const moduleIds = modules.map((m) => m._id);
    const moduleCountMap = new Map();
    const moduleCourseMap = new Map();
    for (const m of modules) {
      const cid = m.course.toString();
      moduleCourseMap.set(m._id.toString(), cid);
      moduleCountMap.set(cid, (moduleCountMap.get(cid) ?? 0) + 1);
    }

    const lessonAgg = moduleIds.length
      ? await Lesson.aggregate([
          { $match: { module: { $in: moduleIds } } },
          { $group: { _id: "$module", count: { $sum: 1 } } },
        ])
      : [];
    const lessonCountMap = new Map();
    for (const row of lessonAgg) {
      const cid = moduleCourseMap.get(row._id.toString());
      if (cid) lessonCountMap.set(cid, (lessonCountMap.get(cid) ?? 0) + row.count);
    }

    const enrollmentMap = new Map(enrollments.map((e) => [e._id.toString(), e]));

    enrichedCourses = courses.map((course) => {
      const cid = course._id.toString();
      const enroll = enrollmentMap.get(cid);
      return {
        ...course,
        stats: {
          modules: moduleCountMap.get(cid) ?? 0,
          lessons: lessonCountMap.get(cid) ?? 0,
          enrollments: enroll?.total ?? 0,
          activeEnrollments: enroll?.active ?? 0,
          completedEnrollments: enroll?.completed ?? 0,
        },
      };
    });
  }

  return {
    courses: enrichedCourses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// GET A SINGLE COURSE
export const getCourseById = async (courseId, user) => {
  const courseQuery = Course.findById(courseId);
  if (user.role === "student") {
    courseQuery.select("-review");
  } else {
    courseQuery
      .populate("review.reviewedBy", "name email")
      .populate("review.history.reviewedBy", "name email");
  }
  const course = await courseQuery.populate(
    "instructor",
    "name email profile.avatar profile.bio"
  );

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";

  const isOwner =
    course.instructor?._id.toString() === user.id.toString();

  const isStudent = user.role === "student";

  if (isStudent && course.status !== "published") {
    const error = new Error("This course is not available.");
    error.statusCode = 403;
    throw error;
  }

  if (user.role === "instructor" && !isOwner) {
    const error = new Error(
      "You are not authorized to view this course."
    );
    error.statusCode = 403;
    throw error;
  }

  if (!isAdmin && !isOwner && !isStudent) {
    const error = new Error(
      "You are not authorized to view this course."
    );
    error.statusCode = 403;
    throw error;
  }

  return course;
};

export const getPublishedCourseCurriculum = async (courseId) => {
  if (!mongoose.isValidObjectId(courseId)) {
    const error = new Error("Invalid course ID.");
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findOne({ _id: courseId, status: "published" })
    .select("_id title")
    .lean();

  if (!course) {
    const error = new Error("Published course not found.");
    error.statusCode = 404;
    throw error;
  }

  const modules = await Module.find({
    course: courseId,
    isPublished: true,
  })
    .select("_id title description order")
    .sort({ order: 1 })
    .lean();

  const lessons = modules.length
    ? await Lesson.find({
        module: { $in: modules.map((module) => module._id) },
        isPublished: true,
      })
        .select("_id module title description duration order")
        .sort({ order: 1 })
        .lean()
    : [];

  return {
    course,
    modules: modules.map((module) => ({
      ...module,
      lessons: lessons.filter(
        (lesson) => lesson.module.toString() === module._id.toString()
      ),
    })),
  };
};

// UPDATE A COURSE
export const updateCourse = async (courseId, courseData, user) => {
  const course = await Course.findById(courseId).select("+thumbnailPublicId");

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";
  const isOwner = course.instructor.toString() === user.id.toString();

  if (!isAdmin && !isOwner) {
    const error = new Error(
      "You are not authorized to update this course."
    );
    error.statusCode = 403;
    throw error;
  }

  // Publication is the admin approval boundary. Instructors may save course
  // edits and drafts, but cannot publish or archive their own courses.
  if (!isAdmin && courseData.status && !["draft", "pending"].includes(courseData.status)) {
    const error = new Error("Instructors can save drafts or submit courses for admin review only.");
    error.statusCode = 403;
    throw error;
  }

  if (isAdmin && courseData.status === "pending") {
    const error = new Error("Administrators cannot submit a course for instructor review.");
    error.statusCode = 400;
    throw error;
  }
  if (isAdmin && courseData.status === "rejected" && !courseData.rejectionReason?.trim()) {
    const error = new Error("A reason is required when rejecting a course.");
    error.statusCode = 400;
    throw error;
  }

  const previousStatus = course.status;
  if (courseData.status === "pending") {
    course.review.submittedAt = new Date();
    if (!Array.isArray(course.review.history)) course.review.history = [];
    course.review.history.push({
      action: "submitted",
      previousStatus,
      newStatus: "pending",
      reason: "",
      reviewedBy: user.id,
      reviewedAt: new Date(),
    });
  }
  if (isAdmin && ["published", "rejected", "archived"].includes(courseData.status)) {
    course.review.reviewedAt = new Date();
    course.review.reviewedBy = user.id;
    course.review.rejectionReason = courseData.status === "rejected" ? courseData.rejectionReason.trim() : "";
    if (!Array.isArray(course.review.history)) course.review.history = [];
    course.review.history.push({
      action: courseData.status === "published" ? "approved" : courseData.status,
      previousStatus,
      newStatus: courseData.status,
      reason: courseData.status === "rejected" ? courseData.rejectionReason.trim() : "",
      reviewedBy: user.id,
      reviewedAt: new Date(),
    });
  }
  delete courseData.rejectionReason;
  const thumbnailChanged =
    courseData.thumbnail !== undefined &&
    courseData.thumbnail !== course.thumbnail;
  const previousThumbnailPublicId = thumbnailChanged
    ? course.thumbnailPublicId
    : "";
  if (thumbnailChanged) course.thumbnailPublicId = "";
  Object.assign(course, courseData);

  await course.save();
  if (previousThumbnailPublicId) {
    await deleteCloudinaryImage(previousThumbnailPublicId);
  }

  return course;
};

// GET FULL COURSE OVERVIEW (SHARED FOR ADMIN OR OWNING INSTRUCTOR)
export const getAdminCourseOverview = async (courseId, user = { role: "admin" }) => {
  if (!mongoose.isValidObjectId(courseId)) {
    const error = new Error("Invalid course ID.");
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findById(courseId)
    .populate("instructor", "name email accountStatus profile.avatar createdAt")
    .populate("review.reviewedBy", "name email")
    .populate("review.history.reviewedBy", "name email")
    .lean();

  if (!course) {
    const error = new Error("Course not found.");
    error.statusCode = 404;
    throw error;
  }

  if (user.role === "instructor" && course.instructor?._id?.toString() !== user.id?.toString()) {
    const error = new Error("You are not authorized to view this course overview.");
    error.statusCode = 403;
    throw error;
  }

  const [modules, enrollmentAgg, quizCount, materialCount] = await Promise.all([
    Module.find({ course: course._id }).sort({ order: 1 }).lean(),
    Enrollment.aggregate([
      { $match: { course: course._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Quiz.countDocuments({ course: course._id }),
    LearningMaterial.countDocuments({ course: course._id }),
  ]);

  const moduleIds = modules.map((m) => m._id);
  const lessons = moduleIds.length
    ? await Lesson.find({ module: { $in: moduleIds } }).sort({ order: 1 }).lean()
    : [];

  const lessonsByModule = new Map();
  for (const lesson of lessons) {
    const mid = lesson.module.toString();
    if (!lessonsByModule.has(mid)) lessonsByModule.set(mid, []);
    lessonsByModule.get(mid).push(lesson);
  }

  const enrollMap = Object.fromEntries(enrollmentAgg.map((e) => [e._id, e.count]));

  return {
    course,
    modules: modules.map((mod) => ({
      ...mod,
      lessons: lessonsByModule.get(mod._id.toString()) || [],
    })),
    stats: {
      modules: modules.length,
      lessons: lessons.length,
      materials: materialCount,
      quizzes: quizCount,
      enrollments: {
        total: (enrollMap.active ?? 0) + (enrollMap.completed ?? 0) + (enrollMap.cancelled ?? 0),
        active: enrollMap.active ?? 0,
        completed: enrollMap.completed ?? 0,
        cancelled: enrollMap.cancelled ?? 0,
      },
    },
  };
};

// ADMIN COURSE APPROVAL / REJECTION / ARCHIVE / RESTORE
export const reviewCourse = async (courseId, adminId, { action, reason = "" }) => {
  if (!mongoose.isValidObjectId(courseId)) {
    const error = new Error("Invalid course ID.");
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findById(courseId);
  if (!course) {
    const error = new Error("Course not found.");
    error.statusCode = 404;
    throw error;
  }

  const previousStatus = course.status;
  const actionMap = {
    approve: { newStatus: "published", historyAction: "approved" },
    reject: { newStatus: "rejected", historyAction: "rejected" },
    archive: { newStatus: "archived", historyAction: "archived" },
    restore: { newStatus: "published", historyAction: "restored" },
  };
  const mapping = actionMap[action];
  if (!mapping) {
    const error = new Error("Invalid review action.");
    error.statusCode = 400;
    throw error;
  }

  if (mapping.newStatus === "published" && (!Number.isFinite(course.duration) || course.duration <= 0)) {
    const error = new Error(
      "Cannot publish a course with zero duration. Please ask the instructor to set a valid duration greater than zero."
    );
    error.statusCode = 400;
    throw error;
  }

  if (action === "reject" && reason.trim().length < 3) {
    const error = new Error("A rejection reason is required.");
    error.statusCode = 400;
    throw error;
  }

  course.status = mapping.newStatus;
  if (!course.review) course.review = {};
  course.review.reviewedAt = new Date();
  course.review.reviewedBy = adminId;
  course.review.rejectionReason = action === "reject" ? reason.trim() : "";
  if (!Array.isArray(course.review.history)) course.review.history = [];
  course.review.history.push({
    action: mapping.historyAction,
    previousStatus,
    newStatus: mapping.newStatus,
    reason: reason.trim(),
    reviewedBy: adminId,
    reviewedAt: new Date(),
  });

  await course.save();

  // Notify instructor of review outcome
  try {
    const labelMap = {
      approve: "Approved & Published",
      reject: "Rejected",
      archive: "Archived",
      restore: "Restored & Published",
    };
    await createNotification({
      recipient: course.instructor,
      sender: adminId,
      title: `Course ${labelMap[action]}`,
      message: `Your course "${course.title}" has been ${labelMap[action].toLowerCase()}.${reason.trim() ? ` Reason: ${reason.trim()}` : ""}`,
      type: "course",
      relatedId: course._id,
      relatedModel: "Course",
    });
  } catch (err) {
    console.error("Course review notification error:", err.message);
  }

  return Course.findById(course._id)
    .populate("instructor", "name email")
    .populate("review.reviewedBy", "name email")
    .populate("review.history.reviewedBy", "name email")
    .lean();
};

// DELETE A COURSE
export const deleteCourse = async (courseId, user) => {
  const course = await Course.findById(courseId);

  if (!course) {
    const error = new Error("Course not found");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = user.role === "admin";
  const isOwner = course.instructor.toString() === user.id.toString();

  if (!isAdmin && !isOwner) {
    const error = new Error(
      "You are not authorized to delete this course."
    );
    error.statusCode = 403;
    throw error;
  }

  const modules = await Module.find({ course: courseId }).select("_id").lean();
  const moduleIds = modules.map((module) => module._id);
  const lessonIds = moduleIds.length
    ? await Lesson.find({ module: { $in: moduleIds } }).distinct("_id")
    : [];
  const hasDependencies = await Promise.all([
    Module.exists({ course: courseId }),
    Lesson.exists({ module: { $in: moduleIds } }),
    LearningMaterial.exists({ $or: [
      { course: courseId },
      { module: { $in: moduleIds } },
      { lesson: { $in: lessonIds } },
    ] }),
    Enrollment.exists({ course: courseId }),
    Progress.exists({ $or: [
      { course: courseId },
      { module: { $in: moduleIds } },
      { lesson: { $in: lessonIds } },
    ] }),
    Quiz.exists({ course: courseId }),
    Announcement.exists({ course: courseId }),
    AIConversation.exists({ course: courseId }),
    Notification.exists({ relatedId: courseId, relatedModel: "Course" }),
  ]);

  if (hasDependencies.some(Boolean)) {
    const error = new Error(
      "This course still has modules, lessons, materials, enrollments, progress, quizzes, announcements, conversations, or notifications. Remove or archive dependent content before deleting the course."
    );
    error.statusCode = 409;
    throw error;
  }

  await course.deleteOne();

  return {
    message: "Course deleted successfully",
  };
};

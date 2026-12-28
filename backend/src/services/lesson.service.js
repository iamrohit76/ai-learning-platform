
import Lesson from "../models/Lesson.js";
import Module from "../models/Module.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Notification from "../models/Notification.js";
import Progress from "../models/Progress.js";
import LearningMaterial from "../models/LearningMaterial.js";
import { emitNotificationToUser } from "../socket/notification.socket.js";
import { reorderOrderedRecords } from "../utils/reorderOrderedRecords.js";
import { recordLessonAccess } from "./progress.service.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// CHECK INSTRUCTOR / ADMIN COURSE ACCESS
const checkCourseManagementAccess = (course, user) => {
  const isAdmin = user.role === "admin";
  const isOwner =
    course.instructor.toString() === user.id;

  if (!isAdmin && !isOwner) {
    throw createError(
      "You are not authorized to manage this course.",
      403
    );
  }
};

// CHECK STUDENT COURSE ACCESS
const checkStudentCourseAccess = async (course, module, lesson, user) => {
  if (
    user.role !== "student" ||
    course.status !== "published" ||
    !module.isPublished ||
    !lesson.isPublished
  ) {
    throw createError("Lesson not found.", 404);
  }

  const enrollment = await Enrollment.findOne({
    student: user.id,
    course: course._id,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw createError(
      "You are not enrolled in this course.",
      403
    );
  }
};

const notifyLessonPublished = async ({ course, lesson, senderId }) => {
  if (course.status !== "published" || !lesson.isPublished) return;
  try {
    const enrollments = await Enrollment.find({
      course: course._id,
      status: { $in: ["active", "completed"] },
    })
      .select("student")
      .lean();
    if (!enrollments.length) return;

    const notifications = enrollments.map((e) => ({
      recipient: e.student,
      sender: senderId,
      title: "New Lesson Published",
      message: `A new lesson "${lesson.title}" is now available in "${course.title}".`,
      type: "course",
      relatedId: course._id,
      relatedModel: "Course",
    }));

    const saved = await Notification.insertMany(notifications);
    for (const item of saved) {
      emitNotificationToUser(item.recipient.toString(), item);
    }
  } catch (err) {
    console.error("Lesson notification error:", err.message);
  }
};

// CREATE LESSON
export const createLesson = async (moduleId, lessonData, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  const lesson = await Lesson.create({
    ...lessonData,
    module: moduleId,
  });

  if (module.isPublished && lesson.isPublished) {
    await notifyLessonPublished({ course, lesson, senderId: user.id });
  }

  return lesson;
};

// GET LESSONS BY MODULE
export const getLessonsByModule = async (moduleId, user) => {
  const module = await Module.findById(moduleId);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    if (
      course.status !== "published" ||
      !module.isPublished
    ) {
      throw createError("Module not found.", 404);
    }

    const enrollment = await Enrollment.findOne({
      student: user.id,
      course: course._id,
      status: { $in: ["active", "completed"] },
    });

    if (!enrollment) {
      throw createError(
        "You are not enrolled in this course.",
        403
      );
    }

    return Lesson.find({
      module: moduleId,
      isPublished: true,
    }).sort({ order: 1 });
  }

  checkCourseManagementAccess(course, user);

  return Lesson.find({ module: moduleId }).sort({ order: 1 });
};

// GET LESSON BY ID
export const getLessonById = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  if (user.role === "student") {
    await checkStudentCourseAccess(
      course,
      module,
      lesson,
      user
    );
    await recordLessonAccess({
      studentId: user.id,
      courseId: course._id,
      moduleId: module._id,
      lessonId: lesson._id,
    });
  } else {
    checkCourseManagementAccess(course, user);
  }

  return lesson;
};

// UPDATE LESSON
export const updateLesson = async (lessonId, lessonData, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  if (lessonData.content !== undefined || lessonData.videoUrl !== undefined) {
    const content = lessonData.content ?? lesson.content ?? "";
    const videoUrl = lessonData.videoUrl ?? lesson.videoUrl ?? "";
    if (!content.trim() && !videoUrl.trim()) {
      throw createError("A lesson must include written content or a video URL.", 400);
    }
  }

  if (lessonData.isPublished === true) {
    const content = lessonData.content ?? lesson.content ?? "";
    const videoUrl = lessonData.videoUrl ?? lesson.videoUrl ?? "";
    if (!content.trim() && !videoUrl.trim()) {
      throw createError("A lesson must include written content or a video URL before publishing.", 400);
    }
  }

  if (lessonData.order !== undefined && lessonData.order !== lesson.order) {
    const lessons = await Lesson.find({ module: module._id })
      .sort({ order: 1 })
      .lean();
    await reorderOrderedRecords({
      Model: Lesson,
      scope: { module: module._id },
      records: lessons,
      movedId: lesson._id,
      nextOrder: lessonData.order,
    });
    lesson.order = lessonData.order;
  }

  const updateData = { ...lessonData };
  delete updateData.order;

  const wasPublished = lesson.isPublished;
  Object.assign(lesson, updateData);
  await lesson.save();

  if (!wasPublished && lesson.isPublished && module.isPublished) {
    await notifyLessonPublished({ course, lesson, senderId: user.id });
  }

  return lesson;
};

// DELETE LESSON
export const deleteLesson = async (lessonId, user) => {
  const lesson = await Lesson.findById(lessonId);

  if (!lesson) {
    throw createError("Lesson not found.", 404);
  }

  const module = await Module.findById(lesson.module);

  if (!module) {
    throw createError("Module not found.", 404);
  }

  const course = await Course.findById(module.course);

  if (!course) {
    throw createError("Course not found.", 404);
  }

  checkCourseManagementAccess(course, user);

  const [hasProgress, hasMaterials] = await Promise.all([
    Progress.exists({ lesson: lesson._id }),
    LearningMaterial.exists({ lesson: lesson._id }),
  ]);
  if (hasProgress || hasMaterials) {
    throw createError(
      "Lessons with student progress or learning materials cannot be deleted.",
      409
    );
  }

  await lesson.deleteOne();

  return { message: "Lesson deleted successfully." };
};
